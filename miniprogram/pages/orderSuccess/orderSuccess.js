Page({
  data: {
    orderInfo: {},
    orderId: ''
  },

  onLoad(options) {
    const orderId = options.orderId || '未知'
    this.setData({
      orderId: orderId,
      orderInfo: {
        orderId: orderId,
        time: new Date().toLocaleString(),
        message: '厨师已收到您的订单，正在准备中...'
      }
    })
  },

  backToHome() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  viewOrders() {
    wx.navigateTo({
      url: '/pages/chef/orders'
    })
  }
})