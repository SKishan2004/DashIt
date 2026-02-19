import React, { useEffect, useState } from 'react'
import Axios from '../utils/Axios'
import SummaryApi from '../common/SummaryApi'
import { toast } from 'react-hot-toast'
import Loading from '../components/Loading'
import NoData from '../components/NoData'

const OrderAdmin = () => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchAllOrders = async () => {
    try {
      setLoading(true)
      const response = await Axios({
        ...SummaryApi.getAllOrders
      })
      if (response.data.success) {
        setOrders(response.data.data)
      }
    } catch (error) {
      toast.error("Failed to fetch orders")
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (orderId, status) => {
    try {
      const response = await Axios({
        ...SummaryApi.updateOrderStatus,
        data: { orderId, status }
      })
      if (response.data.success) {
        toast.success("Status updated")
        fetchAllOrders() // Refresh
      }
    } catch (error) {
      toast.error("Failed to update status")
    }
  }

  useEffect(() => {
    fetchAllOrders()
  }, [])

  if (loading) {
    return <Loading />
  }

  return (
    <div className='p-4'>
      <h1 className='text-2xl font-bold mb-4'>All Orders</h1>
      {!orders.length ? (
        <NoData />
      ) : (
        <div className='grid gap-4'>
          {orders.map((order) => (
            <div key={order._id} className='bg-white border rounded-lg p-4 shadow-sm'>
              <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
                <div>
                  <p className='text-sm text-gray-600'>Order ID</p>
                  <p className='font-semibold'>{order.orderId}</p>
                </div>
                <div>
                  <p className='text-sm text-gray-600'>User</p>
                  <p className='font-semibold'>{order.userId?.name || 'N/A'}</p>
                  <p className='text-sm text-gray-500'>{order.userId?.email}</p>
                </div>
                <div>
                  <p className='text-sm text-gray-600'>Product</p>
                  <div className='flex items-center gap-2'>
                    <img src={order.product_details?.image?.[0]} className='w-10 h-10 object-cover rounded' alt='' />
                    <p className='font-semibold text-sm'>{order.product_details?.name}</p>
                  </div>
                </div>
                <div>
                  <p className='text-sm text-gray-600'>Total</p>
                  <p className='font-semibold'>₹{order.totalAmt}</p>
                </div>
                <div>
                  <p className='text-sm text-gray-600'>Payment Status</p>
                  <span className={`px-2 py-1 rounded text-xs ${
                    order.payment_status === 'PAID' ? 'bg-green-100 text-green-800' :
                    order.payment_status === 'CASH ON DELIVERY' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {order.payment_status}
                  </span>
                </div>
                <div>
                  <p className='text-sm text-gray-600'>Delivery Status</p>
                  <select
                    value={order.delivery_status}
                    onChange={(e) => updateStatus(order._id, e.target.value)}
                    className='border rounded px-2 py-1 text-sm'
                  >
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="out for delivery">Out for Delivery</option>
                    <option value="delivered">Delivered</option>
                  </select>
                </div>
                {order.delivery_status === 'delivered' && order.deliveredAt && (
                  <div>
                    <p className='text-sm text-gray-600'>Delivered At</p>
                    <p className='text-sm'>{new Date(order.deliveredAt).toLocaleString()}</p>
                  </div>
                )}
                {order.userConfirmedDelivery && (
                  <div>
                    <p className='text-sm text-gray-600'>User Confirmed</p>
                    <div className='flex items-center gap-1'>
                      <span className='inline-block bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium'>Confirmed</span>
                      {order.confirmedAt && (
                        <p className='text-xs text-gray-600'>{new Date(order.confirmedAt).toLocaleString()}</p>
                      )}
                    </div>
                  </div>
                )}
                <div>
                  <p className='text-sm text-gray-600'>Created</p>
                  <p className='text-sm'>{new Date(order.createdAt).toLocaleString()}</p>
                </div>
                <div>
                  <p className='text-sm text-gray-600'>Address</p>
                  <p className='text-sm'>{order.delivery_address?.address_line}, {order.delivery_address?.city}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default OrderAdmin