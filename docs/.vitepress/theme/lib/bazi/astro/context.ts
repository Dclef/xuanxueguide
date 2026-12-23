import { getLanguage, withLanguage } from '../i18n';
import { getConfig, withConfig } from './config';

const functionalPrototypes = new WeakSet<object>();

/**
 * 注册需要绑定排盘上下文（语言与配置）的功能类原型。
 */
export const registerContextClass = (prototype: object): void => {
  functionalPrototypes.add(prototype);
};

const isFunctionalInstance = (value: unknown): value is Record<string, unknown> => {
  if (!value || typeof value !== 'object') {
    return false;
  }
  let proto = Object.getPrototypeOf(value);
  while (proto && proto !== Object.prototype) {
    if (functionalPrototypes.has(proto)) {
      return true;
    }
    proto = Object.getPrototypeOf(proto);
  }
  return false;
};

/**
 * 将功能对象及其所有方法、子功能对象绑定到生成时的语言与配置快照。
 * 确保后续修改全局语言或配置不会影响已生成的命盘实例。
 */
export const bindContext = <T extends object>(root: T): T => {
  const snapshotConfig = getConfig();
  const snapshotLanguage = getLanguage();
  const boundObjects = new WeakSet<object>();
  const wrappedFunctions = new WeakSet<Function>();

  const wrapFunction = <F extends (...args: unknown[]) => unknown>(fn: F, owner: object): F => {
    if (wrappedFunctions.has(fn)) {
      return fn;
    }
    const wrapped = function (this: unknown, ...args: unknown[]) {
      const targetThis = this === undefined ? owner : this;
      return withConfig(snapshotConfig, () =>
        withLanguage(snapshotLanguage, () => {
          const result = fn.apply(targetThis, args);
          return bindValue(result);
        }),
      );
    } as F;
    wrappedFunctions.add(wrapped);
    return wrapped;
  };

  const bindValue = <V>(val: V): V => {
    if (!val || typeof val !== 'object') {
      return val;
    }
    if (Array.isArray(val)) {
      val.forEach((item) => bindValue(item));
      return val;
    }
    if (!isFunctionalInstance(val)) {
      for (const prop of Object.values(val as Record<string, unknown>)) {
        if (isFunctionalInstance(prop) || Array.isArray(prop)) {
          bindValue(prop);
        }
      }
      return val;
    }
    if (boundObjects.has(val)) {
      return val;
    }
    boundObjects.add(val);

    // 绑定实例自身属性上的箭头函数及子功能对象
    for (const [key, prop] of Object.entries(val)) {
      if (typeof prop === 'function') {
        (val as Record<string, unknown>)[key] = wrapFunction(prop as (...args: unknown[]) => unknown, val);
      } else if (prop && typeof prop === 'object') {
        bindValue(prop);
      }
    }

    // 绑定原型链方法到实例自身，确保 use(plugin) 等原型方法也运行在快照上下文中
    let proto = Object.getPrototypeOf(val);
    while (proto && proto !== Object.prototype) {
      for (const key of Object.getOwnPropertyNames(proto)) {
        if (key === 'constructor' || Object.prototype.hasOwnProperty.call(val, key)) {
          continue;
        }
        const desc = Object.getOwnPropertyDescriptor(proto, key);
        if (desc && typeof desc.value === 'function') {
          Object.defineProperty(val, key, {
            value: wrapFunction(desc.value, val),
            writable: true,
            configurable: true,
            enumerable: false,
          });
        }
      }
      proto = Object.getPrototypeOf(proto);
    }

    return val;
  };

  return bindValue(root);
};
