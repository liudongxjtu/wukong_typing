export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '键位练习',
      navigationBarBackgroundColor: '#FFF8F0',
      navigationBarTextStyle: 'black',
      backgroundColor: '#FFF8F0',
      backgroundTextStyle: 'dark'
    })
  : {
      navigationBarTitleText: '键位练习',
      navigationBarBackgroundColor: '#FFF8F0',
      navigationBarTextStyle: 'black',
      backgroundColor: '#FFF8F0',
      backgroundTextStyle: 'dark'
    }