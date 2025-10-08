// cloudfunctions/createOrder/index.js
const cloud = require('wx-server-sdk');
cloud.init();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();
  
  try {
    // 创建订单
    const orderData = {
      userId: wxContext.OPENID,
      userName: event.userInfo?.nickName || '家人',
      dishes: event.dishes,
      totalAmount: event.totalAmount,
      status: 'pending',
      createTime: db.serverDate()
    };
    
    const result = await db.collection('orders').add({
      data: orderData
    });
    
    // 发送模板消息给厨师（需要配置模板消息）
    await cloud.openapi.subscribeMessage.send({
      touser: '厨师的OPENID', // 需要提前获取
      templateId: '您的模板ID',
      page: 'pages/chef/orders',
      data: {
        thing1: { value: '家人点餐通知' },
        thing2: { value: `共${event.dishes.length}道菜` },
        thing3: { value: '请查看详细要求' }
      }
    });
    
    return {
      success: true,
      orderId: result._id
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
};