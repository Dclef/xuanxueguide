import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import Layout from './Layout.vue';
import HeritageHome from './components/HeritageHome.vue';
import PaibanWorkspace from './components/PaibanWorkspace.vue';
import './styles/vars.css';
import './styles/home.css';
import './styles/paiban.css';

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('HeritageHome', HeritageHome);
    app.component('PaibanWorkspace', PaibanWorkspace);
  },
} satisfies Theme;
