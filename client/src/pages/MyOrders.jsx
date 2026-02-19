import React, { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import NoData from '../components/NoData'
import Loading from '../components/Loading'
import { FaClock, FaTruck, FaCheckCircle, FaMapMarkerAlt } from 'react-icons/fa'
import { useGlobalContext } from '../provider/GlobalProvider'
import Axios from '../utils/Axios'
import SummaryApi from '../common/SummaryApi'
import AxiosToastError from '../utils/AxiosToastError'
import toast from 'react-hot-toast'

const MyOrders = () => {
  const orders = useSelector(state => state.orders.order)
  const [loading, setLoading] = useState(true)
  const [confirmingOrderId, setConfirmingOrderId] = useState(null)
  const [activeOrders, setActiveOrders] = useState([])
  const [pastOrders, setPastOrders] = useState([])
  const { fetchOrder } = useGlobalContext()

  useEffect(() => {
    const loadOrders = async () => {
      setLoading(true)
      if (fetchOrder) {
        await fetchOrder()
      }
      setLoading(false)
    }
    
    loadOrders()
  }, [])

  // Separate active and past orders
  useEffect(() => {
    if (orders && orders.length > 0) {
      const active = orders.filter(order => !order.userConfirmedDelivery)
      const past = orders.filter(order => order.userConfirmedDelivery)
      setActiveOrders(active)
      setPastOrders(past)
    } else {
      setActiveOrders([])
      setPastOrders([])
    }
  }, [orders])

  const getStatusIcon = (status) => {
    switch (status) {
      case 'processing': return <FaClock className="text-yellow-500" />
      case 'shipped': return <FaTruck className="text-blue-500" />
      case 'out for delivery': return <FaTruck className="text-orange-500" />
      case 'delivered': return <FaCheckCircle className="text-green-500" />
      default: return <FaClock className="text-gray-500" />
    }
  }

  const getPaymentBadge = (status) => {
    if (status === 'PAID') {
      return <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">Paid</span>
    } else if (status === 'CASH ON DELIVERY') {
      return <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">Cash on Delivery</span>
    }
    return <span className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-medium">Pending</span>
  }

  const getDeliveryBadge = (status) => {
    const colors = {
      'processing': 'bg-yellow-100 text-yellow-800',
      'shipped': 'bg-blue-100 text-blue-800',
      'out for delivery': 'bg-orange-100 text-orange-800',
      'delivered': 'bg-green-100 text-green-800'
    }
    return <span className={`${colors[status] || 'bg-gray-100 text-gray-800'} px-2 py-1 rounded-full text-xs font-medium capitalize`}>{status}</span>
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleConfirmDelivery = async (orderId) => {
    try {
      setConfirmingOrderId(orderId)
      toast.loading("Confirming delivery...")

      const response = await Axios({
        ...SummaryApi.confirmDelivery,
        data: {
          orderId: orderId
        }
      })

      if (response.data.success) {
        toast.dismiss()
        toast.success("Delivery confirmed successfully!")
        // Refresh orders to update the view
        if (fetchOrder) {
          await fetchOrder()
        }
      }
    } catch (error) {
      toast.dismiss()
      AxiosToastError(error)
    } finally {
      setConfirmingOrderId(null)
    }
  }

  if (loading) {
    return <Loading />
  }

  return (
    <div className='p-4'>
      {/* Active Orders Section */}
      <div>
        <h1 className='text-2xl font-bold mb-6'>My Orders</h1>
        
        {!activeOrders[0] ? (
          <NoData />
        ) : (
          <div className='space-y-4'>
            {activeOrders.map((order, index) => (
              <div key={order._id + index + "order"} className='bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden'>
                {/* Order Header */}
                <div className='bg-gray-50 px-4 py-3 border-b'>
                  <div className='flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2'>
                    <div>
                      <h3 className='font-semibold text-lg'>Order #{order.orderId}</h3>
                      <p className='text-sm text-gray-600'>{formatDate(order.createdAt)}</p>
                    </div>
                    <div className='flex gap-2'>
                      {getPaymentBadge(order.payment_status)}
                      {getDeliveryBadge(order.delivery_status)}
                    </div>
                  </div>
                </div>

                {/* Order Content */}
                <div className='p-4'>
                  <div className='grid grid-cols-1 lg:grid-cols-3 gap-4'>
                    {/* Product Info */}
                    <div className='flex items-center gap-3'>
                      <img
                        src={order.product_details?.image?.[0]}
                        className='w-16 h-16 object-cover rounded-lg border'
                        alt={order.product_details?.name}
                      />
                      <div>
                        <h4 className='font-medium text-sm'>{order.product_details?.name}</h4>
                        <p className='text-lg font-bold text-green-600'>₹{order.totalAmt}</p>
                      </div>
                    </div>

                    {/* Delivery Timeline */}
                    <div className='lg:col-span-1'>
                      <h5 className='font-medium mb-2 flex items-center gap-2'>
                        {getStatusIcon(order.delivery_status)}
                        Delivery Status
                      </h5>
                      <div className='space-y-2'>
                        {['processing', 'shipped', 'out for delivery', 'delivered'].map((status, idx) => (
                          <div key={status} className='flex items-center gap-2'>
                            <div className={`w-3 h-3 rounded-full ${
                              order.delivery_status === status ? 'bg-blue-500' : 'bg-gray-300'
                            }`} />
                            <span className={`text-sm capitalize ${
                              order.delivery_status === status ? 'font-medium text-blue-600' : 'text-gray-500'
                            }`}>
                              {status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Delivery Address & Confirm Button */}
                    <div className='flex flex-col justify-between'>
                      <div>
                        <h5 className='font-medium mb-2 flex items-center gap-2'>
                          <FaMapMarkerAlt className='text-gray-500' />
                          Delivery Address
                        </h5>
                        <div className='text-sm text-gray-600'>
                          <p>{order.delivery_address?.address_line}</p>
                          <p>{order.delivery_address?.city}, {order.delivery_address?.state} {order.delivery_address?.pincode}</p>
                          <p>{order.delivery_address?.country}</p>
                          {order.delivery_address?.mobile && <p>Mobile: {order.delivery_address.mobile}</p>}
                        </div>
                      </div>

                      {/* Confirm Delivery Button */}
                      {order.delivery_status === 'delivered' && !order.userConfirmedDelivery && (
                        <button
                          onClick={() => handleConfirmDelivery(order._id)}
                          disabled={confirmingOrderId === order._id}
                          className='mt-4 w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded transition'
                        >
                          {confirmingOrderId === order._id ? 'Confirming...' : 'Confirm Delivery'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Past Orders Section */}
      {pastOrders.length > 0 && (
        <div className='mt-12'>
          <h2 className='text-2xl font-bold mb-6'>Past Orders</h2>
          <div className='space-y-4'>
            {pastOrders.map((order, index) => (
              <div key={order._id + index + "past"} className='bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden opacity-75'>
                {/* Order Header */}
                <div className='bg-gray-50 px-4 py-3 border-b'>
                  <div className='flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2'>
                    <div>
                      <h3 className='font-semibold text-lg'>Order #{order.orderId}</h3>
                      <p className='text-sm text-gray-600'>Confirmed on {formatDate(order.confirmedAt)}</p>
                    </div>
                    <div className='flex gap-2'>
                      {getPaymentBadge(order.payment_status)}
                      <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">Confirmed</span>
                    </div>
                  </div>
                </div>

                {/* Order Content */}
                <div className='p-4'>
                  <div className='grid grid-cols-1 lg:grid-cols-3 gap-4'>
                    {/* Product Info */}
                    <div className='flex items-center gap-3'>
                      <img
                        src={order.product_details?.image?.[0]}
                        className='w-16 h-16 object-cover rounded-lg border'
                        alt={order.product_details?.name}
                      />
                      <div>
                        <h4 className='font-medium text-sm'>{order.product_details?.name}</h4>
                        <p className='text-lg font-bold text-green-600'>₹{order.totalAmt}</p>
                      </div>
                    </div>

                    {/* Delivery Details */}
                    <div>
                      <h5 className='font-medium mb-2'>Delivery Details</h5>
                      <div className='text-sm text-gray-600'>
                        <p>Delivered: {order.deliveredAt ? formatDate(order.deliveredAt) : 'N/A'}</p>
                        <p>Order ID: {order.orderId}</p>
                      </div>
                    </div>

                    {/* Delivery Address */}
                    <div>
                      <h5 className='font-medium mb-2 flex items-center gap-2'>
                        <FaMapMarkerAlt className='text-gray-500' />
                        Address
                      </h5>
                      <div className='text-sm text-gray-600'>
                        <p>{order.delivery_address?.address_line}</p>
                        <p>{order.delivery_address?.city}, {order.delivery_address?.state} {order.delivery_address?.pincode}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default MyOrders
