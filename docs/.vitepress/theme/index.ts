import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import Layout from './Layout.vue';
import CalendarWorkspace from './components/CalendarWorkspace.vue';
import ChengguWorkspace from './components/ChengguWorkspace.vue';
import HehunWorkspace from './components/HehunWorkspace.vue';
import HeritageHome from './components/HeritageHome.vue';
import LiurenWorkspace from './components/LiurenWorkspace.vue';
import LiuyaoWorkspace from './components/LiuyaoWorkspace.vue';
import MeihuaWorkspace from './components/MeihuaWorkspace.vue';
import PaibanWorkspace from './components/PaibanWorkspace.vue';
import QimenWorkspace from './components/QimenWorkspace.vue';
import './styles/vars.css';
import './styles/home.css';
import './styles/paiban.css';
import './styles/tools.css';
import './styles/guide.css';

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('HeritageHome', HeritageHome);
    app.component('PaibanWorkspace', PaibanWorkspace);
    app.component('CalendarWorkspace', CalendarWorkspace);
    app.component('HehunWorkspace', HehunWorkspace);
    app.component('LiuyaoWorkspace', LiuyaoWorkspace);
    app.component('MeihuaWorkspace', MeihuaWorkspace);
    app.component('QimenWorkspace', QimenWorkspace);
    app.component('LiurenWorkspace', LiurenWorkspace);
    app.component('ChengguWorkspace', ChengguWorkspace);
  },
} satisfies Theme;
