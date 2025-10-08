// pages/simple/simple.js
Page({
  data: {
    message: 'Hello, 简单测试页面!',
    count: 0
  },

  onLoad() {
    console.log('简单页面加载成功')
  },

  onShow() {
    console.log('简单页面显示')
  },

  tapButton() {
    const newCount = this.data.count + 1
    this.setData({
      count: newCount,
      message: `按钮点击了 ${newCount} 次`
    })
    wx.showToast({
      title: '点击成功!',
      icon: 'success'
    })
  }
})