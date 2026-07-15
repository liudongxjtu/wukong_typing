export default defineAppConfig({
  pages: [
    'pages/index/index',
    'pages/keyboard-practice/index',
    'pages/word-practice/index',
    'pages/pinyin-practice/index',
    'pages/profile/index',
  ],
  window: {
    backgroundTextStyle: 'dark',
    navigationBarBackgroundColor: '#FFF8F0',
    navigationBarTitleText: '悟空打字',
    navigationBarTextStyle: 'black',
    backgroundColor: '#FFF8F0',
    // @ts-ignore - WeChat mini-program tablet support
    resizable: true,
    pageOrientation: 'auto'
  }
})
