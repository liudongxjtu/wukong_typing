export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '打字练习',
      navigationBarBackgroundColor: '#FFF8F0',
      navigationBarTextStyle: 'black',
      backgroundColor: '#FFF8F0',
      backgroundTextStyle: 'dark'
    })
  : {
      navigationBarTitleText: '打字练习',
      navigationBarBackgroundColor: '#FFF8F0',
      navigationBarTextStyle: 'black',
      backgroundColor: '#FFF8F0',
      backgroundTextStyle: 'dark'
    }