import React, { useState } from 'react'
import { FaCloudUploadAlt } from "react-icons/fa";
import uploadImage from '../utils/UploadImage';
import Loading from '../components/Loading';
import ViewImage from '../components/ViewImage';
import { MdDelete } from "react-icons/md";
import { useSelector, useDispatch } from 'react-redux'
import { IoClose } from "react-icons/io5";
import AddFieldComponent from '../components/AddFieldComponent';
import Axios from '../utils/Axios';
import SummaryApi from '../common/SummaryApi';
import AxiosToastError from '../utils/AxiosToastError';
import successAlert from '../utils/SuccessAlert';
import { setAllCategory, setAllSubCategory } from '../store/productSlice';

const UploadProduct = () => {
  const dispatch = useDispatch()
  const [data,setData] = useState({
      name : "",
      image : [],
      category : [],
      subCategory : [],
      unit : "",
      stock : "",
      price : "",
      discount : "",
      description : "",
      more_details : {},
  })
  const [imageLoading,setImageLoading] = useState(false)
  const [ViewImageURL,setViewImageURL] = useState("")
  const allCategory = useSelector(state => state.product.allCategory)
  const [selectCategory,setSelectCategory] = useState("")
  const [selectSubCategory,setSelectSubCategory] = useState("")
  const allSubCategory = useSelector(state => state.product.allSubCategory)

  const [openAddField,setOpenAddField] = useState(false)
  const [fieldName,setFieldName] = useState("")

  // Bulk import states
  const [bulkFiles, setBulkFiles] = useState([])
  const [bulkUploading, setBulkUploading] = useState(false)
  const [bulkResult, setBulkResult] = useState(null)
  const [folderStructure, setFolderStructure] = useState(null)
  const [previewMode, setPreviewMode] = useState(false)


  const handleChange = (e)=>{
    const { name, value} = e.target 

    setData((preve)=>{
      return{
          ...preve,
          [name]  : value
      }
    })
  }

  const handleUploadImage = async(e)=>{
    const file = e.target.files[0]

    if(!file){
      return 
    }
    setImageLoading(true)
    const response = await uploadImage(file)
    const { data : ImageResponse } = response
    const imageUrl = ImageResponse.data.url 

    setData((preve)=>{
      return{
        ...preve,
        image : [...preve.image,imageUrl]
      }
    })
    setImageLoading(false)

  }

  const handleDeleteImage = async(index)=>{
      data.image.splice(index,1)
      setData((preve)=>{
        return{
            ...preve
        }
      })
  }

  const handleRemoveCategory = async(index)=>{
    data.category.splice(index,1)
    setData((preve)=>{
      return{
        ...preve
      }
    })
  }
  
  const handleRemoveSubCategory = async(index)=>{
      data.subCategory.splice(index,1)
      setData((preve)=>{
        return{
          ...preve
        }
      })
  }

  const handleAddField = ()=>{
    setData((preve)=>{
      return{
          ...preve,
          more_details : {
            ...preve.more_details,
            [fieldName] : ""
          }
      }
    })
    setFieldName("")
    setOpenAddField(false)
  }

  const handleSubmit = async(e)=>{
    e.preventDefault()
    console.log("data",data)

    try {
      const response = await Axios({
          ...SummaryApi.createProduct,
          data : data
      })
      const { data : responseData} = response

      if(responseData.success){
          successAlert(responseData.message)
          setData({
            name : "",
            image : [],
            category : [],
            subCategory : [],
            unit : "",
            stock : "",
            price : "",
            discount : "",
            description : "",
            more_details : {},
          })

      }
    } catch (error) {
        AxiosToastError(error)
    }
  }

  const handleBulkUpload = async (e) => {
    e.preventDefault()
    if (bulkFiles.length === 0) {
      return
    }

    setBulkUploading(true)
    setBulkResult(null)

    try {
      const formData = new FormData()
      bulkFiles.forEach(file => {
        formData.append('files', file)
      })

      const response = await Axios({
        ...SummaryApi.bulkImport,
        data: formData,
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      const { data: responseData } = response

      if (responseData.success) {
        setBulkResult(responseData.data)
        successAlert("Bulk import completed")
        setBulkFiles([])
        setPreviewMode(false)
        
        // Refresh categories and subcategories
        try {
          const catResponse = await Axios({
            ...SummaryApi.getCategory
          })
          if (catResponse.data.success) {
            dispatch(setAllCategory(catResponse.data.data.sort((a, b) => a.name.localeCompare(b.name))))
          }
          
          const subCatResponse = await Axios({
            ...SummaryApi.getSubCategory
          })
          if (subCatResponse.data.success) {
            dispatch(setAllSubCategory(subCatResponse.data.data.sort((a, b) => a.name.localeCompare(b.name))))
          }
        } catch (error) {
          console.log("Error refreshing categories:", error)
        }
      }
    } catch (error) {
      AxiosToastError(error)
    } finally {
      setBulkUploading(false)
    }
  }

  const handleBulkFileSelect = (e) => {
    const files = Array.from(e.target.files)
    setBulkFiles(files)
    
    // Build folder structure for preview
    const structure = {}
    files.forEach(file => {
      const path = file.webkitRelativePath || file.name
      const parts = path.split('/')
      
      if (parts.length >= 4) {
        const category = parts[1]
        const subCategory = parts[2]
        const product = parts[3]
        const fileName = parts[parts.length - 1]
        
        if (!structure[category]) {
          structure[category] = {}
        }
        if (!structure[category][subCategory]) {
          structure[category][subCategory] = []
        }
        
        const productKey = `${product} (${fileName})`
        if (!structure[category][subCategory].includes(productKey)) {
          structure[category][subCategory].push(productKey)
        }
      }
    })
    
    setFolderStructure(structure)
    setPreviewMode(true)
  }

  return (
    <>
      {/* Single Product Upload Section */}
      <section className=''>
        <div className='p-2 bg-white shadow-md flex items-center justify-between'>
            <h2 className='font-semibold'>Upload Product</h2>
        </div>
        <div className='grid p-3'>
            <form className='grid gap-4' onSubmit={handleSubmit}>
                <div className='grid gap-1'>
                  <label htmlFor='name' className='font-medium'>Name</label>
                  <input 
                    id='name'
                    type='text'
                    placeholder='Enter product name'
                    name='name'
                    value={data.name}
                    onChange={handleChange}
                    required
                    className='bg-blue-50 p-2 outline-none border focus-within:border-primary-200 rounded'
                  />
                </div>
                <div className='grid gap-1'>
                  <label htmlFor='description' className='font-medium'>Description</label>
                  <textarea 
                    id='description'
                    type='text'
                    placeholder='Enter product description'
                    name='description'
                    value={data.description}
                    onChange={handleChange}
                    required
                    multiple 
                    rows={3}
                    className='bg-blue-50 p-2 outline-none border focus-within:border-primary-200 rounded resize-none'
                  />
                </div>
                <div>
                    <p className='font-medium'>Image</p>
                    <div>
                      <label htmlFor='productImage' className='bg-blue-50 h-24 border rounded flex justify-center items-center cursor-pointer'>
                          <div className='text-center flex justify-center items-center flex-col'>
                            {
                              imageLoading ?  <Loading/> : (
                                <>
                                   <FaCloudUploadAlt size={35}/>
                                   <p>Upload Image</p>
                                </>
                              )
                            }
                          </div>
                          <input 
                            type='file'
                            id='productImage'
                            className='hidden'
                            accept='image/*'
                            onChange={handleUploadImage}
                          />
                      </label>
                      <div className='flex flex-wrap gap-4'>
                        {
                          data.image.map((img,index) =>{
                              return(
                                <div key={img+index} className='h-20 mt-1 w-20 min-w-20 bg-blue-50 border relative group'>
                                  <img
                                    src={img}
                                    alt={img}
                                    className='w-full h-full object-scale-down cursor-pointer' 
                                    onClick={()=>setViewImageURL(img)}
                                  />
                                  <div onClick={()=>handleDeleteImage(index)} className='absolute bottom-0 right-0 p-1 bg-red-600 hover:bg-red-600 rounded text-white hidden group-hover:block cursor-pointer'>
                                    <MdDelete/>
                                  </div>
                                </div>
                              )
                          })
                        }
                      </div>
                    </div>
                </div>
                <div className='grid gap-1'>
                  <label className='font-medium'>Category</label>
                  <div>
                    <select
                      className='bg-blue-50 border w-full p-2 rounded'
                      value={selectCategory}
                      onChange={(e)=>{
                        const value = e.target.value 
                        const category = allCategory.find(el => el._id === value )
                        
                        setData((preve)=>{
                          return{
                            ...preve,
                            category : [...preve.category,category],
                          }
                        })
                        setSelectCategory("")
                      }}
                    >
                      <option value={""}>Select Category</option>
                      {
                        allCategory.map((c,index)=>{
                          return(
                            <option key={c._id} value={c?._id}>{c.name}</option>
                          )
                        })
                      }
                    </select>
                    <div className='flex flex-wrap gap-3'>
                      {
                        data.category.map((c,index)=>{
                          return(
                            <div key={c._id+index+"productsection"} className='text-sm flex items-center gap-1 bg-blue-50 mt-2'>
                              <p>{c.name}</p>
                              <div className='hover:text-red-500 cursor-pointer' onClick={()=>handleRemoveCategory(index)}>
                                <IoClose size={20}/>
                              </div>
                            </div>
                          )
                        })
                      }
                    </div>
                  </div>
                </div>
                <div className='grid gap-1'>
                  <label className='font-medium'>Sub Category</label>
                  <div>
                    <select
                      className='bg-blue-50 border w-full p-2 rounded'
                      value={selectSubCategory}
                      onChange={(e)=>{
                        const value = e.target.value 
                        const subCategory = allSubCategory.find(el => el._id === value )

                        setData((preve)=>{
                          return{
                            ...preve,
                            subCategory : [...preve.subCategory,subCategory]
                          }
                        })
                        setSelectSubCategory("")
                      }}
                    >
                      <option value={""} className='text-neutral-600'>Select Sub Category</option>
                      {
                        allSubCategory.map((c,index)=>{
                          return(
                            <option key={c._id} value={c?._id}>{c.name}</option>
                          )
                        })
                      }
                    </select>
                    <div className='flex flex-wrap gap-3'>
                      {
                        data.subCategory.map((c,index)=>{
                          return(
                            <div key={c._id+index+"productsection"} className='text-sm flex items-center gap-1 bg-blue-50 mt-2'>
                              <p>{c.name}</p>
                              <div className='hover:text-red-500 cursor-pointer' onClick={()=>handleRemoveSubCategory(index)}>
                                <IoClose size={20}/>
                              </div>
                            </div>
                          )
                        })
                      }
                    </div>
                  </div>
                </div>

                <div className='grid gap-1'>
                  <label htmlFor='unit' className='font-medium'>Unit</label>
                  <input 
                    id='unit'
                    type='text'
                    placeholder='Enter product unit'
                    name='unit'
                    value={data.unit}
                    onChange={handleChange}
                    required
                    className='bg-blue-50 p-2 outline-none border focus-within:border-primary-200 rounded'
                  />
                </div>

                <div className='grid gap-1'>
                  <label htmlFor='stock' className='font-medium'>Number of Stock</label>
                  <input 
                    id='stock'
                    type='number'
                    placeholder='Enter product stock'
                    name='stock'
                    value={data.stock}
                    onChange={handleChange}
                    required
                    className='bg-blue-50 p-2 outline-none border focus-within:border-primary-200 rounded'
                  />
                </div>

                <div className='grid gap-1'>
                  <label htmlFor='price' className='font-medium'>Price</label>
                  <input 
                    id='price'
                    type='number'
                    placeholder='Enter product price'
                    name='price'
                    value={data.price}
                    onChange={handleChange}
                    required
                    className='bg-blue-50 p-2 outline-none border focus-within:border-primary-200 rounded'
                  />
                </div>

                <div className='grid gap-1'>
                  <label htmlFor='discount' className='font-medium'>Discount</label>
                  <input 
                    id='discount'
                    type='number'
                    placeholder='Enter product discount'
                    name='discount'
                    value={data.discount}
                    onChange={handleChange}
                    required
                    className='bg-blue-50 p-2 outline-none border focus-within:border-primary-200 rounded'
                  />
                </div>

                {Object?.keys(data?.more_details)?.map((k,index)=>{
                    return(
                      <div key={k} className='grid gap-1'>
                        <label htmlFor={k} className='font-medium'>{k}</label>
                        <input 
                          id={k}
                          type='text'
                          value={data?.more_details[k]}
                          onChange={(e)=>{
                              const value = e.target.value 
                              setData((preve)=>{
                                return{
                                    ...preve,
                                    more_details : {
                                      ...preve.more_details,
                                      [k] : value
                                    }
                                }
                              })
                          }}
                          required
                          className='bg-blue-50 p-2 outline-none border focus-within:border-primary-200 rounded'
                        />
                      </div>
                    )
                })}

                <div onClick={()=>setOpenAddField(true)} className='hover:bg-primary-200 bg-white py-1 px-3 w-32 text-center font-semibold border border-primary-200 hover:text-neutral-900 cursor-pointer rounded'>
                  Add Fields
                </div>

                <button
                  className='bg-primary-100 hover:bg-primary-200 py-2 rounded font-semibold text-white'
                >
                  Submit
                </button>
            </form>
        </div>

        {ViewImageURL && (
          <ViewImage url={ViewImageURL} close={()=>setViewImageURL("")}/>
        )}

        {openAddField && (
          <AddFieldComponent 
            value={fieldName}
            onChange={(e)=>setFieldName(e.target.value)}
            submit={handleAddField}
            close={()=>setOpenAddField(false)} 
          />
        )}
      </section>

      {/* Bulk Import Section */}
      <section className='mt-8'>
        <div className='p-2 bg-white shadow-md flex items-center justify-between'>
          <h2 className='font-semibold'>Bulk Import Products</h2>
        </div>
        <div className='grid p-3'>
          {!previewMode ? (
            <form className='grid gap-4' onSubmit={(e) => { e.preventDefault(); }}>
              <div className='grid gap-1'>
                <label className='font-medium'>Select Product Folder</label>
                <div>
                  <label htmlFor='bulkFolder' className='bg-blue-50 h-32 border rounded flex justify-center items-center cursor-pointer'>
                    <div className='text-center flex justify-center items-center flex-col'>
                      {bulkUploading ? (
                        <Loading />
                      ) : (
                        <>
                          <FaCloudUploadAlt size={35} />
                          <p>Upload Product Folder</p>
                          <p className='text-xs text-gray-400'>Folder: Category &gt; Subcategory &gt; Product</p>
                        </>
                      )}
                    </div>
                    <input
                      type='file'
                      id='bulkFolder'
                      className='hidden'
                      webkitdirectory='true'
                      directory='true'
                      mozdirectory='true'
                      multiple
                      onChange={handleBulkFileSelect}
                    />
                  </label>
                  {bulkFiles.length > 0 && (
                    <p className='mt-2 text-sm text-green-600'>{bulkFiles.length} files selected</p>
                  )}
                </div>
              </div>
            </form>
          ) : (
            <form className='grid gap-4' onSubmit={handleBulkUpload}>
              {/* Folder Structure Preview */}
              <div className='bg-white border rounded p-4'>
                <h3 className='font-semibold mb-4'>Folder Structure Preview</h3>
                <div className='max-h-96 overflow-y-auto border rounded p-3 bg-gray-50'>
                  {Object.keys(folderStructure).map((category) => (
                    <div key={category} className='mb-4'>
                      <div className='font-semibold text-blue-700 flex items-center gap-2'>
                        <span>📁</span>
                        {category}
                      </div>
                      <div className='ml-6 mt-2'>
                        {Object.keys(folderStructure[category]).map((subCategory) => (
                          <div key={subCategory} className='mb-3'>
                            <div className='font-medium text-green-700 flex items-center gap-2'>
                              <span>📂</span>
                              {subCategory}
                            </div>
                            <div className='ml-6 mt-1'>
                              {folderStructure[category][subCategory].map((product, idx) => (
                                <div key={idx} className='text-sm text-gray-700 flex items-center gap-2 py-1'>
                                  <span>📦</span>
                                  {product}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className='flex gap-2'>
                <button
                  type='button'
                  onClick={() => {
                    setPreviewMode(false)
                    setBulkFiles([])
                    setFolderStructure(null)
                  }}
                  className='flex-1 bg-gray-400 hover:bg-gray-500 text-white py-2 rounded font-semibold'
                >
                  Change Selection
                </button>
                <button
                  type='submit'
                  className='flex-1 bg-primary-100 hover:bg-primary-200 text-white py-2 rounded font-semibold'
                  disabled={bulkUploading}
                >
                  {bulkUploading ? 'Importing...' : 'Confirm & Import'}
                </button>
              </div>
            </form>
          )}

          {bulkResult && (
            <div className='mt-4 p-4 bg-gray-50 rounded'>
              <h3 className='font-semibold mb-2'>Import Summary</h3>
              <div className='grid grid-cols-3 gap-4 mb-4'>
                <div className='text-center'>
                  <p className='text-2xl font-bold text-green-600'>{bulkResult.added}</p>
                  <p className='text-sm'>Added</p>
                </div>
                <div className='text-center'>
                  <p className='text-2xl font-bold text-yellow-600'>{bulkResult.skipped}</p>
                  <p className='text-sm'>Skipped</p>
                </div>
                <div className='text-center'>
                  <p className='text-2xl font-bold text-red-600'>{bulkResult.failed}</p>
                  <p className='text-sm'>Failed</p>
                </div>
              </div>
              <div className='max-h-40 overflow-y-auto'>
                <h4 className='font-medium mb-2'>Details:</h4>
                <ul className='text-sm space-y-1'>
                  {bulkResult.details.map((detail, index) => (
                    <li key={index} className='text-gray-700'>• {detail}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

export default UploadProduct
