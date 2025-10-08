const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const db = cloud.database()
  
  console.log('=== 云函数开始执行 ===')
  console.log('收到事件数据:', JSON.stringify(event, null, 2))
  console.log('用户OpenID:', wxContext.OPENID)
  
  try {
    // 验证必要数据
    if (!event.dishes || !Array.isArray(event.dishes) || event.dishes.length === 0) {
      throw new Error('菜品数据不能为空')
    }

    if (!event.totalAmount || event.totalAmount <= 0) {
      throw new Error('订单金额无效')
    }

    // 准备订单数据
    const orderData = {
      _openid: wxContext.OPENID,
      userName: event.userInfo?.nickName || '家人',
      avatarUrl: event.userInfo?.avatarUrl || '',
      dishes: event.dishes,
      totalAmount: event.totalAmount,
      status: 'pending',
      createTime: db.serverDate(),
      updateTime: db.serverDate()
    }

    console.log('准备创建的订单数据:', JSON.stringify(orderData, null, 2))

    // 创建订单
    const result = await db.collection('orders').add({
      data: orderData
    })

    console.log('订单创建成功, 文档ID:', result._id)

    // 返回成功结果
    return {
      success: true,
      orderId: result._id,
      message: '订单创建成功',
      data: {
        orderId: result._id,
        totalAmount: orderData.totalAmount,
        dishCount: orderData.dishes.length
      }
    }

  } catch (error) {
    console.error('=== 云函数执行错误 ===')
    console.error('错误信息:', error.message)
    console.error('错误堆栈:', error.stack)
    
    // 返回统一的错误格式
    return {
      success: false,
      error: error.message,
      errorCode: 'ORDER_CREATE_FAILED'
    }
  }
}