import Stripe from "../config/stripe.js";
import CartProductModel from "../models/cartproduct.model.js";
import OrderModel from "../models/order.model.js";
import UserModel from "../models/user.model.js";
import mongoose from "mongoose";
import crypto from "crypto";

 export async function CashOnDeliveryOrderController(request,response){
    try {
        const userId = request.userId // auth middleware 
        const { list_items, totalAmt, addressId,subTotalAmt } = request.body 

        const payload = list_items.map(el => {
            return({
                userId : userId,
                orderId : `ORD-${new mongoose.Types.ObjectId()}`,
                productId : el.productId._id, 
                product_details : {
                    name : el.productId.name,
                    image : el.productId.image
                } ,
                paymentId : "",
                payment_status : "CASH ON DELIVERY",
                delivery_address : addressId ,
                delivery_status : "processing",
                subTotalAmt  : subTotalAmt,
                totalAmt  :  totalAmt,
            })
        })

        const generatedOrder = await OrderModel.insertMany(payload)

        ///remove from the cart
        const removeCartItems = await CartProductModel.deleteMany({ userId : userId })
        const updateInUser = await UserModel.updateOne({ _id : userId }, { shopping_cart : []})

        return response.json({
            message : "Order successfully",
            error : false,
            success : true,
            data : generatedOrder
        })

    } catch (error) {
        return response.status(500).json({
            message : error.message || error ,
            error : true,
            success : false
        })
    }
}

export const pricewithDiscount = (price,dis = 1)=>{
    const discountAmout = Math.ceil((Number(price) * Number(dis)) / 100)
    const actualPrice = Number(price) - Number(discountAmout)
    return actualPrice
}

export async function paymentController(request,response){
    try {
        const userId = request.userId // auth middleware 
        const { list_items, totalAmt, addressId,subTotalAmt } = request.body 

        const user = await UserModel.findById(userId)

        const line_items  = list_items.map(item =>{
            return{
               price_data : {
                    currency : 'inr',
                    product_data : {
                        name : item.productId.name,
                        images : item.productId.image,
                        metadata : {
                            productId : item.productId._id
                        }
                    },
                    unit_amount : pricewithDiscount(item.productId.price,item.productId.discount) * 100   
               },
               adjustable_quantity : {
                    enabled : true,
                    minimum : 1
               },
               quantity : item.quantity 
            }
        })

        const params = {
            submit_type : 'pay',
            mode : 'payment',
            payment_method_types : ['card'],
            customer_email : user.email,
            metadata : {
                userId : userId,
                addressId : addressId
            },
            line_items : line_items,
            success_url : `${process.env.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url : `${process.env.FRONTEND_URL}/cancel`
        }

        const session = await Stripe.checkout.sessions.create(params)

        return response.status(200).json(session)

    } catch (error) {
        return response.status(500).json({
            message : error.message || error,
            error : true,
            success : false
        })
    }
}


const getOrderProductItems = async({
    lineItems,
    userId,
    addressId,
    paymentId,
    payment_status,
 })=>{
    const productList = []

    if(lineItems?.data?.length){
        for(const item of lineItems.data){
            const product = await Stripe.products.retrieve(item.price.product)

            const paylod = {
                userId : userId,
                orderId : `ORD-${new mongoose.Types.ObjectId()}`,
                productId : product.metadata.productId, 
                product_details : {
                    name : product.name,
                    image : product.images
                } ,
                paymentId : paymentId,
                payment_status : payment_status,
                delivery_address : addressId,
                delivery_status : "processing",
                subTotalAmt  : Number(item.amount_total / 100),
                totalAmt  :  Number(item.amount_total / 100),
            }

            productList.push(paylod)
        }
    }

    return productList
}

//http://localhost:8080/api/order/webhook
export async function webhookStripe(request,response){
    const event = request.body;
    const endPointSecret = process.env.STRIPE_ENPOINT_WEBHOOK_SECRET_KEY

    try {
        console.log("Webhook event:", event.type)

        // Handle the event
        switch (event.type) {
            case 'checkout.session.completed':
                try {
                    const session = event.data.object;
                    const lineItems = await Stripe.checkout.sessions.listLineItems(session.id)
                    const userId = session.metadata.userId
                    
                    if (!userId || !session.metadata.addressId) {
                        console.error("Missing userId or addressId in session metadata")
                        return response.status(400).json({ received: false, error: "Missing metadata" })
                    }
                    
                    const orderProduct = await getOrderProductItems(
                        {
                            lineItems : lineItems,
                            userId : userId,
                            addressId : session.metadata.addressId,
                            paymentId  : session.payment_intent,
                            payment_status : "PAID",
                        })
                    
                    if (orderProduct.length === 0) {
                        console.error("No order products created")
                        return response.status(400).json({ received: false, error: "No products" })
                    }

                    const order = await OrderModel.insertMany(orderProduct)

                    console.log("Orders created:", order.length)
                    
                    if(Boolean(order[0])){
                        const removeCartProductDB = await CartProductModel.deleteMany({ userId : userId })
                        const updateInUser = await UserModel.findByIdAndUpdate(userId, { shopping_cart : [] })
                        console.log("Cart cleared for user:", userId)
                    }
                } catch (sessionError) {
                    console.error("Error processing checkout session:", sessionError)
                    return response.status(500).json({ received: false, error: sessionError.message })
                }
                break;
            default:
                console.log(`Unhandled event type ${event.type}`);
        }

        // Return a response to acknowledge receipt of the event
        return response.json({received: true});
    } catch (error) {
        console.error("Webhook error:", error)
        return response.status(500).json({received: false, error: error.message});
    }
}


export async function getOrderDetailsController(request,response){
    try {
        const userId = request.userId // order id

        const orderlist = await OrderModel.find({ userId : userId }).sort({ createdAt : -1 }).populate('delivery_address')

        return response.json({
            message : "order list",
            data : orderlist,
            error : false,
            success : true
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || error,
            error : true,
            success : false
        })
    }
}

export async function getAllOrdersController(request,response){
    try {
        const orders = await OrderModel.find().sort({ createdAt : -1 }).populate('delivery_address').populate('userId', 'name email')

        return response.json({
            message : "All orders",
            data : orders,
            error : false,
            success : true
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || error,
            error : true,
            success : false
        })
    }
}

export async function updateOrderStatusController(request,response){
    try {
        const { orderId, status } = request.body

        const updateObj = { 
            delivery_status : status,
            updatedAt : new Date()
        }

        // Set deliveredAt timestamp when status becomes "delivered"
        if (status === "delivered") {
            updateObj.deliveredAt = new Date()
        }

        const updateOrder = await OrderModel.updateOne({ _id : orderId }, updateObj)

        return response.json({
            message : "Order status updated",
            error : false,
            success : true
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || error,
            error : true,
            success : false
        })
    }
}

export async function confirmDeliveryController(request, response){
    try {
        const userId = request.userId // from auth middleware
        const { orderId } = request.body

        if (!orderId) {
            return response.status(400).json({
                message: "Order ID required",
                error: true,
                success: false
            })
        }

        // Find the order and verify it belongs to the user
        const order = await OrderModel.findById(orderId)

        if (!order) {
            return response.status(404).json({
                message: "Order not found",
                error: true,
                success: false
            })
        }

        if (order.userId.toString() !== userId) {
            return response.status(403).json({
                message: "Unauthorized to confirm this order",
                error: true,
                success: false
            })
        }

        // Check if already confirmed
        if (order.userConfirmedDelivery) {
            return response.status(400).json({
                message: "Order already confirmed",
                error: true,
                success: false
            })
        }

        // Check if order is delivered
        if (order.delivery_status !== "delivered") {
            return response.status(400).json({
                message: "Order must be delivered before confirmation",
                error: true,
                success: false
            })
        }

        // Update order with confirmation
        const updatedOrder = await OrderModel.findByIdAndUpdate(
            orderId,
            {
                userConfirmedDelivery: true,
                confirmedAt: new Date()
            },
            { new: true }
        ).populate('delivery_address')

        return response.json({
            message: "Delivery confirmed successfully",
            error: false,
            success: true,
            data: updatedOrder
        })

    } catch (error) {
        console.error("Confirm delivery error:", error)
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        })
    }
}

export async function paymentSuccessController(request, response){
    try {
        const userId = request.userId
        const { sessionId } = request.body

        if (!sessionId) {
            return response.status(400).json({
                message: "Session ID required",
                error: true,
                success: false
            })
        }

        // Retrieve the session from Stripe
        const session = await Stripe.checkout.sessions.retrieve(sessionId)

        // Verify the payment was successful
        if (session.payment_status !== 'paid') {
            return response.status(400).json({
                message: "Payment not completed",
                error: true,
                success: false
            })
        }

        // Get line items for the session
        const lineItems = await Stripe.checkout.sessions.listLineItems(sessionId)

        // Create order products
        const orderProduct = await getOrderProductItems({
            lineItems: lineItems,
            userId: userId,
            addressId: session.metadata.addressId,
            paymentId: session.payment_intent,
            payment_status: "PAID"
        })

        if (orderProduct.length === 0) {
            return response.status(400).json({
                message: "No products in order",
                error: true,
                success: false
            })
        }

        // Create the orders
        const order = await OrderModel.insertMany(orderProduct)

        console.log("Orders created from success callback:", order.length)

        // Clear user's cart
        if (Boolean(order[0])) {
            await CartProductModel.deleteMany({ userId: userId })
            await UserModel.findByIdAndUpdate(userId, { shopping_cart: [] })
            console.log("Cart cleared for user:", userId)
        }

        return response.json({
            message: "Order created successfully",
            error: false,
            success: true,
            data: order
        })

    } catch (error) {
        console.error("Payment success error:", error)
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        })
    }
}
