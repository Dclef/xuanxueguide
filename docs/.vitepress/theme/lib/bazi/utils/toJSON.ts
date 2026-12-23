/**
 * 将功能类实例安全序列化为普通 JSON 对象（剔除方法、私有字段并防止循环引用，同时保留共享引用）。
 */
export const serialize = <T>(root: unknown): T => {
  const ancestors = new WeakSet<object>();

  const clone = (val: unknown): unknown => {
    if (val === null || typeof val !== 'object') {
      return val;
    }

    if (val instanceof Date) {
      return val.toISOString();
    }

    if (ancestors.has(val as object)) {
      return undefined;
    }

    ancestors.add(val as object);
    try {
      if (Array.isArray(val)) {
        return val.map((item) => clone(item));
      }

      const output: Record<string, unknown> = {};
      for (const [key, propVal] of Object.entries(val as Record<string, unknown>)) {
        if (key.startsWith('_') || key === 'plugins' || typeof propVal === 'function') {
          continue;
        }
        const clonedProp = clone(propVal);
        if (clonedProp !== undefined) {
          output[key] = clonedProp;
        }
      }

      return output;
    } finally {
      ancestors.delete(val as object);
    }
  };

  return clone(root) as T;
};

