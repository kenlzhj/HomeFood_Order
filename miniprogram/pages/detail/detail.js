Page({
  data: {
    dish: {},
    selectedFlavor: '清蒸',
    quantity: 1
  },

  onLoad(options) {
    this.dishId = options.id
    this.loadDishDetail()
  },

  async loadDishDetail() {
    try {
      const db = wx.cloud.database()
      const result = await db.collection('dishes').doc(this.dishId).get()
      
      this.setData({
        dish: result.data
      })
    } catch (error) {
      console.error('加载菜品详情失败:', error)
      // 使用示例数据
      this.setData({
        dish: this.getSampleDish()
      })
    }
  },

  getSampleDish() {
    return {
      _id: this.dishId,
      name: "示例菜品",
      price: 30,
      image: "/images/dish1.jpg",
      material: ["示例原料1", "示例原料2"],
      cookingMethod: "示例烹饪方式",
      description: "示例描述"
    }
  },

  selectFlavor(e) {
    this.setData({
      selectedFlavor: e.currentTarget.dataset.flavor
    })
  },

  increaseQuantity() {
    this.setData({
      quantity: this.data.quantity + 1
    })
  },

  decreaseQuantity() {
    if (this.data.quantity > 1) {
      this.setData({
        quantity: this.data.quantity - 1
      })
    }
  },

  addToCart() {
    const { dish, selectedFlavor, quantity } = this.data
    
    let cart = wx.getStorageSync('cart') || []
    
    // 检查是否已存在相同菜品和口味
    const existingIndex = cart.findIndex(item => 
      item.dishId === dish._id && item.flavor === selectedFlavor
    )
    
    if (existingIndex > -1) {
      // 更新数量
      cart[existingIndex].quantity += quantity
    } else {
      // 添加新项目
      cart.push({
        dishId: dish._id,
        name: dish.name,
        price: dish.price,
        image: dish.image,
        flavor: selectedFlavor,
        material: dish.material,
        cookingMethod: dish.cookingMethod,
        quantity: quantity
      })
    }
    
    wx.setStorageSync('cart', cart)
    
    wx.showToast({
      title: '添加成功',
      icon: 'success'
    })
    
    // 返回首页
    setTimeout(() => {
      wx.navigateBack()
    }, 1500)
  }
})