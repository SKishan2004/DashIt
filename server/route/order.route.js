import { Router } from 'express'
import auth from '../middleware/auth.js'
import { CashOnDeliveryOrderController, getOrderDetailsController, getAllOrdersController, updateOrderStatusController, paymentController, webhookStripe, paymentSuccessController, confirmDeliveryController } from '../controllers/order.controller.js'

const orderRouter = Router()

orderRouter.post("/cash-on-delivery",auth,CashOnDeliveryOrderController)
orderRouter.post('/checkout',auth,paymentController)
orderRouter.post('/payment-success',auth,paymentSuccessController)
orderRouter.post('/webhook',webhookStripe)
orderRouter.post('/confirm-delivery',auth,confirmDeliveryController)
orderRouter.get("/order-list",auth,getOrderDetailsController)
orderRouter.get("/all-orders",auth,getAllOrdersController)
orderRouter.put("/update-status",auth,updateOrderStatusController)

export default orderRouter