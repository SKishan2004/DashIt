import React, { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import Axios from '../utils/Axios'
import SummaryApi from '../common/SummaryApi'
import AxiosToastError from '../utils/AxiosToastError'
import { useDispatch } from 'react-redux'
import { handleAddItemCart } from '../store/cartProduct'
import { useGlobalContext } from '../provider/GlobalProvider'

const Success = () => {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [isCreatingOrder, setIsCreatingOrder] = useState(true)
  const dispatch = useDispatch()
  const { fetchOrder } = useGlobalContext()

  useEffect(() => {
    const sessionId = searchParams.get('session_id')
    
    if (sessionId) {
      // Create order from payment success
      createOrderFromPayment(sessionId)
    }
  }, [])

  const createOrderFromPayment = async (sessionId) => {
    try {
      const response = await Axios({
        ...SummaryApi.payment_success,
        data: {
          sessionId: sessionId
        }
      })

      if (response.data.success) {
        console.log("Order created successfully:", response.data.data)
        dispatch(handleAddItemCart([]))
        
        // Fetch updated orders from API
        if (fetchOrder) {
          await fetchOrder()
        }
        
        setIsCreatingOrder(false)
      }
    } catch (error) {
      console.error("Error creating order:", error)
      AxiosToastError(error)
      setIsCreatingOrder(false)
    }
  }

  if (isCreatingOrder) {
    return (
      <div className='m-2 w-full max-w-md bg-blue-200 p-4 py-5 rounded mx-auto flex flex-col justify-center items-center gap-5'>
        <p className='text-blue-800 font-bold text-lg text-center'>Processing your order...</p>
      </div>
    )
  }

  return (
    <div className='m-2 w-full max-w-md bg-green-200 p-4 py-5 rounded mx-auto flex flex-col justify-center items-center gap-5'>
        <p className='text-green-800 font-bold text-lg text-center'>{Boolean(location?.state?.text) ? location?.state?.text : "Payment"} Successfully</p>
        <div className='flex gap-3'>
          <Link to="/" className="border border-green-900 text-green-900 hover:bg-green-900 hover:text-white transition-all px-4 py-1">Go To Home</Link>
          <Link to="/order" className="border border-green-900 text-green-900 hover:bg-green-900 hover:text-white transition-all px-4 py-1">View Order</Link>
        </div>
    </div>
  )
}

export default Success
