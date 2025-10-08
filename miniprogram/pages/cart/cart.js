// pages/cart/cart.js
Page({
  data: {
    cartItems: [],
    totalAmount: 0,
    totalQuantity: 0
  },

  onLoad() {
    this.loadCart()
  },

  onShow() {
    this.loadCart()
  },

  loadCart() {
    const cart = wx.getStorageSync('cart') || []
    const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0)
    
    this.setData({
      cartItems: cart,
      totalAmount,
      totalQuantity
    })
  },

  increaseItem(e) {
    const index = e.currentTarget.dataset.index
    this.updateItemQuantity(index, 1)
  },

  decreaseItem(e) {
    const index = e.currentTarget.dataset.index
    this.updateItemQuantity(index, -1)
  },

  updateItemQuantity(index, change) {
    let cart = this.data.cartItems
    cart[index].quantity += change
    
    if (cart[index].quantity <= 0) {
      cart.splice(index, 1)
    }
    
    wx.setStorageSync('cart', cart)
    this.loadCart()
  },

  async submitOrder() {
    if (this.data.cartItems.length === 0) {
      wx.showToast({
        title: '请先选择菜品',
        icon: 'none'
      })
      return
    }

    try {
      wx.showLoading({
        title: '提交中...',
      })

      console.log('开始提交订单，购物车数据:', this.data.cartItems)

      // 准备订单数据 - 确保数据格式正确
      const orderData = {
        dishes: this.data.cartItems.map(item => ({
          dishId: item.dishId || item._id || 'unknown',
          name: item.name,
          price: item.price,
          image: item.image,
          flavor: item.flavor,
          material: item.material,
          cookingMethod: item.cookingMethod,
          quantity: item.quantity
        })),
        totalAmount: this.data.totalAmount,
        userInfo: { 
          nickName: '家人', 
          avatarUrl: '/images/default-avatar.png' 
        }
      }

      console.log('调用云函数参数:', orderData)

      // 调用云函数创建订单
      const result = await wx.cloud.callFunction({
        name: 'createOrder',
        data: orderData
      })

      console.log('云函数返回完整结果:', result)

      // 检查云函数返回结果
      if (result.result && result.result.success === true) {
        // 清空购物车
        wx.removeStorageSync('cart')
        
        wx.hideLoading()
        wx.showToast({
          title: '下单成功',
          icon: 'success',
          duration: 2000
        })

        // 跳转到成功页面
        setTimeout(() => {
          wx.navigateTo({
            url: '/pages/orderSuccess/orderSuccess?orderId=' + (result.result.orderId || '')
          })
        }, 1500)
      } else {
        // 云函数返回了失败结果
        const errorMsg = result.result?.error || result.result?.message || '订单创建失败'
        throw new Error(errorMsg)
      }

    } catch (error) {
      console.error('提交订单完整错误:', error)
      
      let errorMsg = '提交失败'
      
      if (error.errCode === -404011) {
        errorMsg = '云函数不存在，请检查云函数是否部署'
      } else if (error.errCode === -501001) {
        errorMsg = '云环境配置错误'
      } else if (error.message) {
        errorMsg = error.message
      }
      
      wx.hideLoading()
      wx.showToast({
        title: errorMsg,
        icon: 'none',
        duration: 3000
      })
    }
  },

  continueShopping() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  // 测试云函数连接
  async testOrderFunction() {
    try {
      wx.showLoading({ title: '测试中...' })
      
      const testData = {
        dishes: [
          {
            dishId: 'test001',
            name: '测试菜品',
            price: 38,
            image: '/images/dish1.jpg',
            flavor: '微辣',
            material: ['测试原料1', '测试原料2'],
            cookingMethod: '测试烹饪',
            quantity: 1
          }
        ],
        totalAmount: 38,
        userInfo: { nickName: '测试用户' }
      }
      
      const result = await wx.cloud.callFunction({
        name: 'createOrder',
        data: testData
      })
      
      wx.hideLoading()
      
      let content = ''
      if (result.result && result.result.success) {
        content = `✅ 测试成功！\n订单ID: ${result.result.orderId}\n金额: ${result.result.data.totalAmount}`
      } else {
        content = `❌ 测试失败\n错误: ${result.result?.error || '未知错误'}`
      }
      
      wx.showModal({
        title: '云函数测试',
        content: content,
        showCancel: false
      })
    } catch (error) {
      wx.hideLoading()
      wx.showModal({
        title: '云函数测试失败',
        content: `错误: ${error.errMsg || error.message}\n错误码: ${error.errCode}`,
        showCancel: false
      })
    }
  }
})