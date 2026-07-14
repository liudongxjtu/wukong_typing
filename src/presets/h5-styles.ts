/**
 * H5 端特殊样式注入
 * 如无必要，请勿修改本文件
 */

import { IS_H5_ENV } from './env';

const H5_BASE_STYLES = `
/* H5 端隐藏 TabBar 空图标（只隐藏没有 src 的图标） */
.weui-tabbar__icon:not([src]),
.weui-tabbar__icon[src=''] {
  display: none !important;
}

.weui-tabbar__item:has(.weui-tabbar__icon:not([src])) .weui-tabbar__label,
.weui-tabbar__item:has(.weui-tabbar__icon[src='']) .weui-tabbar__label {
  margin-top: 0 !important;
}

/* Vite 错误覆盖层无法选择文本的问题 */
vite-error-overlay {
  /* stylelint-disable-next-line property-no-vendor-prefix */
  -webkit-user-select: text !important;
}

vite-error-overlay::part(window) {
  max-width: 90vw;
  padding: 10px;
}

.taro_page {
  overflow: auto;
}

::-webkit-scrollbar {
  width: 4px;
  height: 4px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 2px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.3);
}

/* H5 导航栏页面自动添加顶部间距 */
body.h5-navbar-visible .taro_page {
  padding-top: 44px;
}

body.h5-navbar-visible .toaster[data-position^="top"] {
  top: 44px !important;
}

/* Sheet 组件在 H5 导航栏下的位置修正 */
body.h5-navbar-visible .sheet-content:not([data-side="bottom"]) {
    top: 44px !important;
}

/* H5 端组件默认样式修复 */
taro-view-core {
    display: block;
}

taro-text-core {
    display: inline;
}

taro-input-core {
    display: block;
    width: 100%;
}

taro-input-core input {
    width: 100%;
    background: transparent;
    border: none;
    outline: none;
}

taro-input-core.taro-otp-hidden-input input {
    color: transparent;
    caret-color: transparent;
    -webkit-text-fill-color: transparent;
}

/* 全局按钮样式重置 */
taro-button-core,
button {
    margin: 0 !important;
    padding: 0 !important;
    line-height: inherit;
    display: flex;
    align-items: center;
    justify-content: center;
}

taro-button-core::after,
button::after {
    border: none;
}

taro-textarea-core > textarea,
.taro-textarea,
textarea.taro-textarea {
    resize: none !important;
}
`;

const PC_WIDESCREEN_STYLES = `
/* 大屏全屏布局（面向 Pad/电脑的大屏应用，不限制手机框） */
html {
  font-size: 15px !important;
}

body {
  background-color: #FFF8F0 !important;
  min-height: 100vh !important;
  width: 100% !important;
  max-width: 100% !important;
}

#app {
  width: 100% !important;
  max-width: 100% !important;
  height: 100% !important;
  background-color: #FFF8F0 !important;
}

.taro_router {
  width: 100% !important;
  max-width: 100% !important;
  height: 100% !important;
}

.taro_page {
  width: 100% !important;
  max-width: 100% !important;
}
`;

const PC_WIDESCREEN_PHONE_FRAME = ``;

function injectStyles() {
  const style = document.createElement('style');
  style.innerHTML =
    H5_BASE_STYLES + PC_WIDESCREEN_STYLES + PC_WIDESCREEN_PHONE_FRAME;
  document.head.appendChild(style);
}

function setupTabbarDetection() {
  const checkTabbar = () => {
    const hasTabbar = !!document.querySelector('.taro-tabbar__container');
    document.body.classList.toggle('no-tabbar', !hasTabbar);
  };

  checkTabbar();

  const observer = new MutationObserver(checkTabbar);
  observer.observe(document.body, { childList: true, subtree: true });
}

export function injectH5Styles() {
  if (!IS_H5_ENV) return;

  injectStyles();
  setupTabbarDetection();
}
