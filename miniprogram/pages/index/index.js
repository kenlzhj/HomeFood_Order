// pages/index/index.js
Page({
  data: {
    message: '首页加载成功！'
  },

  onLoad() {
    console.log('首页加载完成')
  },

  onShow() {
    console.log('首页显示')
  },

  testTap() {
    wx.showToast({
      title: '点击成功！',
      icon: 'success'
    })
  }
})