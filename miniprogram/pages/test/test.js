Page({
  data: {
    testResult: '',
    cloudStatus: '',
    environmentInfo: ''
  },

  onLoad() {
    this.checkCloudStatus()
    this.getEnvironmentInfo()
  },

  // 检查云开发状态
  async checkCloudStatus() {
    try {
      const db = wx.cloud.database()
      
      // 测试数据库连接
      const dishesResult = await db.collection('dishes').get()
      const ordersResult = await db.collection('orders').get()
      
      this.setData({
        cloudStatus: `✅ 云开发连接正常\n菜品数: ${dishesResult.data.length}\n订单数: ${ordersResult.data.length}`
      })
    } catch (error) {
      this.setData({
        cloudStatus: `❌ 云开发连接失败: ${error.errMsg || error.message}`
      })
    }
  },

  // 获取环境信息
  getEnvironmentInfo() {
    const env = wx.cloud ? '已初始化' : '未初始化'
    this.setData({
      environmentInfo: `云开发: ${env}`
    })
  },

  // 测试云函数 - 重点测试这个！
  async testCloudFunction() {
    try {
      wx.showLoading({ title: '测试中...' })
      
      const result = await wx.cloud.callFunction({
        name: 'createOrder',
        data: {
          dishes: [
            {
              dishId: 'test001',
              name: '测试菜品',
              price: 100,
              quantity: 1,
              flavor: '测试口味',
              cookingMethod: '测试烹饪',
              material: ['测试原料'],
              image: '/images/dish1.jpg'
            }
          ],
          totalAmount: 100,
          userInfo: { nickName: '测试用户' }
        }
      })
      
      wx.hideLoading()
      
      console.log('云函数返回结果:', result)
      
      if (result.result && result.result.success) {
        this.setData({
          testResult: `✅ 云函数测试成功！\n订单ID: ${result.result.orderId}\n金额: ${result.result.data.totalAmount}`
        })
      } else {
        this.setData({
          testResult: `❌ 云函数返回失败\n错误: ${result.result?.error || '未知错误'}`
        })
      }
      
    } catch (error) {
      wx.hideLoading()
      console.error('云函数调用错误:', error)
      this.setData({
        testResult: `❌ 云函数调用失败\n错误码: ${error.errCode}\n错误信息: ${error.errMsg}`
      })
    }
  },

  // 查看云函数日志
  async viewCloudLogs() {
    try {
      // 在云开发控制台查看日志
      wx.showModal({
        title: '查看日志',
        content: '请在云开发控制台 → 云函数 → 日志中查看详细执行日志',
        showCancel: false
      })
    } catch (error) {
      console.error('查看日志失败:', error)
    }
  },

  // 检查购物车数据
  checkCartData() {
    const cart = wx.getStorageSync('cart') || []
    this.setData({
      testResult: `购物车数据: ${JSON.stringify(cart, null, 2)}`
    })
  }
})