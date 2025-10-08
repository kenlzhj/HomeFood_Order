// pages/chef/orders.js - 添加烹饪指南功能
Page({
  data: {
    orders: [],
    filterStatus: 'all',
    showCookingGuide: false, // 控制烹饪指南显示
    cookingGuideData: {},    // 烹饪指南数据
    selectedOrderId: ''      // 当前选中的订单ID
  },

  onLoad() {
    this.loadOrders()
  },

  onShow() {
    this.loadOrders()
  },

  // 加载订单数据
  async loadOrders() {
    try {
      const db = wx.cloud.database()
      let query = db.collection('orders').orderBy('createTime', 'desc')
      
      if (this.data.filterStatus !== 'all') {
        query = query.where({
          status: this.data.filterStatus
        })
      }
      
      const result = await query.get()
      
      console.log('加载订单数据:', result.data)
      this.setData({
        orders: result.data
      })
    } catch (error) {
      console.error('加载订单失败:', error)
      // 尝试加载本地订单
      this.loadLocalOrders()
    }
  },

  // 加载本地订单
  loadLocalOrders() {
    const localOrders = wx.getStorageSync('localOrders') || []
    if (this.data.filterStatus !== 'all') {
      const filteredOrders = localOrders.filter(order => order.status === this.data.filterStatus)
      this.setData({ orders: filteredOrders })
    } else {
      this.setData({ orders: localOrders })
    }
  },

  // 过滤订单
  filterOrders(e) {
    const status = e.currentTarget.dataset.status
    this.setData({
      filterStatus: status
    }, () => {
      this.loadOrders()
    })
  },

  // 开始制作
  async startCooking(e) {
    const orderId = e.currentTarget.dataset.id
    await this.updateOrderStatus(orderId, 'cooking')
  },

  // 完成订单
  async completeOrder(e) {
    const orderId = e.currentTarget.dataset.id
    await this.updateOrderStatus(orderId, 'completed')
  },

  // 更新订单状态
  async updateOrderStatus(orderId, status) {
    try {
      // 检查是否是本地订单
      if (orderId.startsWith('local_')) {
        const orders = wx.getStorageSync('localOrders') || []
        const orderIndex = orders.findIndex(order => order._id === orderId)
        if (orderIndex > -1) {
          orders[orderIndex].status = status
          orders[orderIndex].updateTime = new Date().toLocaleString()
          wx.setStorageSync('localOrders', orders)
        }
      } else {
        const db = wx.cloud.database()
        await db.collection('orders').doc(orderId).update({
          data: {
            status: status,
            updateTime: db.serverDate()
          }
        })
      }
      
      wx.showToast({
        title: status === 'cooking' ? '开始制作' : '制作完成',
        icon: 'success'
      })
      
      this.loadOrders()
    } catch (error) {
      console.error('更新订单状态失败:', error)
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      })
    }
  },

  // 查看烹饪指南
  async showCookingGuide(e) {
    const orderId = e.currentTarget.dataset.id
    const order = this.data.orders.find(o => o._id === orderId)
    
    if (!order) {
      wx.showToast({
        title: '订单不存在',
        icon: 'none'
      })
      return
    }

    try {
      wx.showLoading({
        title: '生成烹饪指南...',
      })

      // 生成烹饪指南数据
      const cookingGuide = await this.generateCookingGuide(order)
      
      this.setData({
        showCookingGuide: true,
        cookingGuideData: cookingGuide,
        selectedOrderId: orderId
      })
      
      wx.hideLoading()
    } catch (error) {
      wx.hideLoading()
      wx.showToast({
        title: '生成指南失败',
        icon: 'none'
      })
    }
  },

  // 生成烹饪指南
  async generateCookingGuide(order) {
    const db = wx.cloud.database()
    
    // 收集所有菜品的详细信息
    const dishDetails = []
    
    for (const dishItem of order.dishes) {
      try {
        // 尝试从数据库获取菜品详情
        const result = await db.collection('dishes').doc(dishItem.dishId).get()
        dishDetails.push({
          ...dishItem,
          details: result.data
        })
      } catch (error) {
        // 如果数据库获取失败，使用订单中的基本信息
        dishDetails.push({
          ...dishItem,
          details: {
            name: dishItem.name,
            cookingMethod: dishItem.cookingMethod,
            material: dishItem.material,
            cookingSteps: ['暂无详细步骤，请按常规方法烹饪'],
            cookingTime: '未知',
            difficulty: '普通',
            tips: ''
          }
        })
      }
    }

    // 计算总时间和汇总信息
    const totalDishes = order.dishes.reduce((sum, item) => sum + item.quantity, 0)
    const uniqueDishes = [...new Set(order.dishes.map(item => item.name))].length

    // 汇总所有原材料
    const allMaterials = {}
    dishDetails.forEach(dish => {
      dish.details.material.forEach(material => {
        const [name, amount] = material.split(/(\d+)/).filter(Boolean)
        if (allMaterials[name]) {
          allMaterials[name] += parseInt(amount) || 1
        } else {
          allMaterials[name] = parseInt(amount) || 1
        }
      })
    })

    return {
      orderInfo: {
        orderId: order._id,
        customer: order.userName,
        orderTime: this.formatTime(order.createTime),
        totalAmount: order.totalAmount,
        totalDishes,
        uniqueDishes
      },
      materialsSummary: Object.entries(allMaterials).map(([name, amount]) => ({
        name,
        amount: amount + (typeof amount === 'number' ? '份' : '')
      })),
      dishes: dishDetails.map(dish => ({
        name: dish.name,
        quantity: dish.quantity,
        flavor: dish.flavor,
        cookingMethod: dish.details.cookingMethod,
        cookingSteps: dish.details.cookingSteps || ['暂无详细步骤'],
        cookingTime: dish.details.cookingTime || '未知',
        difficulty: dish.details.difficulty || '普通',
        tips: dish.details.tips || '',
        material: dish.details.material
      })),
      cookingPlan: this.generateCookingPlan(dishDetails)
    }
  },

  // 生成烹饪计划
  generateCookingPlan(dishes) {
    const plan = []
    
    // 按烹饪时间排序
    const sortedDishes = dishes.sort((a, b) => {
      const timeA = this.parseCookingTime(a.details.cookingTime)
      const timeB = this.parseCookingTime(b.details.cookingTime)
      return timeB - timeA // 时间长的先做
    })

    sortedDishes.forEach((dish, index) => {
      plan.push({
        step: index + 1,
        dish: dish.name,
        action: `开始准备${dish.name}`,
        time: dish.details.cookingTime,
        priority: dish.details.cookingTime > '30分钟' ? '高' : '中'
      })
    })

    return plan
  },

  // 解析烹饪时间
  parseCookingTime(timeStr) {
    if (!timeStr) return 0
    const match = timeStr.match(/(\d+)/)
    return match ? parseInt(match[1]) : 0
  },

  // 关闭烹饪指南
  closeCookingGuide() {
    this.setData({
      showCookingGuide: false,
      cookingGuideData: {},
      selectedOrderId: ''
    })
  },

  // 打印烹饪指南（模拟）
  printCookingGuide() {
    wx.showToast({
      title: '已发送到厨房打印机',
      icon: 'success'
    })
  },

  // 查看订单详情
  viewOrderDetail(e) {
    const orderId = e.currentTarget.dataset.id
    const order = this.data.orders.find(o => o._id === orderId)
    
    if (order) {
      let detail = `订单号: ${order._id}\n`
      detail += `客户: ${order.userName}\n`
      detail += `时间: ${this.formatTime(order.createTime)}\n`
      detail += `状态: ${this.getStatusText(order.status)}\n`
      detail += `总金额: ￥${order.totalAmount}\n\n`
      detail += `菜品详情:\n`
      
      order.dishes.forEach((dish, index) => {
        detail += `${index + 1}. ${dish.name} x${dish.quantity}\n`
        detail += `   口味: ${dish.flavor}\n`
        detail += `   烹饪: ${dish.cookingMethod}\n`
        detail += `   原料: ${dish.material.join('、')}\n\n`
      })
      
      wx.showModal({
        title: '订单详情',
        content: detail,
        showCancel: false
      })
    }
  },

  // 格式化时间
  formatTime(time) {
    if (!time) return ''
    if (typeof time === 'string') return time
    const date = new Date(time)
    return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`
  },

  // 获取状态文本
  getStatusText(status) {
    const statusMap = {
      'pending': '待处理',
      'cooking': '制作中', 
      'completed': '已完成'
    }
    return statusMap[status] || status
  },

  // 刷新订单
  refreshOrders() {
    this.loadOrders()
    wx.showToast({
      title: '刷新成功',
      icon: 'success'
    })
  }
})