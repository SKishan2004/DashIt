import ProductModel from "../models/product.model.js";
import CategoryModel from "../models/category.model.js";
import SubCategoryModel from "../models/subCategory.model.js";
import uploadImageClodinary from "../utils/uploadImageClodinary.js";

export const createProductController = async(request,response)=>{
    try {
        const { 
            name ,
            image ,
            category,
            subCategory,
            unit,
            stock,
            price,
            discount,
            description,
            more_details,
        } = request.body 

        if(!name || !image[0] || !category[0] || !subCategory[0] || !unit || !price || !description ){
            return response.status(400).json({
                message : "Enter required fields",
                error : true,
                success : false
            })
        }

        const product = new ProductModel({
            name ,
            image ,
            category,
            subCategory,
            unit,
            stock,
            price,
            discount,
            description,
            more_details,
        })
        const saveProduct = await product.save()

        return response.json({
            message : "Product Created Successfully",
            data : saveProduct,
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

export const getProductController = async(request,response)=>{
    try {
        
        let { page, limit, search } = request.body 

        if(!page){
            page = 1
        }

        if(!limit){
            limit = 10
        }

        const query = search ? {
            $text : {
                $search : search
            }
        } : {}

        const skip = (page - 1) * limit

        const [data,totalCount] = await Promise.all([
            ProductModel.find(query).sort({createdAt : -1 }).skip(skip).limit(limit).populate('category subCategory'),
            ProductModel.countDocuments(query)
        ])

        return response.json({
            message : "Product data",
            error : false,
            success : true,
            totalCount : totalCount,
            totalNoPage : Math.ceil( totalCount / limit),
            data : data
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || error,
            error : true,
            success : false
        })
    }
}

export const getProductByCategory = async(request,response)=>{
    try {
        const { id } = request.body 

        if(!id){
            return response.status(400).json({
                message : "provide category id",
                error : true,
                success : false
            })
        }

        const product = await ProductModel.find({ 
            category : { $in : id }
        }).limit(15)

        return response.json({
            message : "category product list",
            data : product,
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

export const getProductByCategoryAndSubCategory  = async(request,response)=>{
    try {
        const { categoryId,subCategoryId,page,limit } = request.body

        if(!categoryId || !subCategoryId){
            return response.status(400).json({
                message : "Provide categoryId and subCategoryId",
                error : true,
                success : false
            })
        }

        if(!page){
            page = 1
        }

        if(!limit){
            limit = 10
        }

        const query = {
            category : { $in :categoryId  },
            subCategory : { $in : subCategoryId }
        }

        const skip = (page - 1) * limit

        const [data,dataCount] = await Promise.all([
            ProductModel.find(query).sort({createdAt : -1 }).skip(skip).limit(limit),
            ProductModel.countDocuments(query)
        ])

        return response.json({
            message : "Product list",
            data : data,
            totalCount : dataCount,
            page : page,
            limit : limit,
            success : true,
            error : false
        })

    } catch (error) {
        return response.status(500).json({
            message : error.message || error,
            error : true,
            success : false
        })
    }
}

export const getProductDetails = async(request,response)=>{
    try {
        const { productId } = request.body 

        const product = await ProductModel.findOne({ _id : productId })


        return response.json({
            message : "product details",
            data : product,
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

//update product
export const updateProductDetails = async(request,response)=>{
    try {
        const { _id } = request.body 

        if(!_id){
            return response.status(400).json({
                message : "provide product _id",
                error : true,
                success : false
            })
        }

        const updateProduct = await ProductModel.updateOne({ _id : _id },{
            ...request.body
        })

        return response.json({
            message : "updated successfully",
            data : updateProduct,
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

//delete product
export const deleteProductDetails = async(request,response)=>{
    try {
        const { _id } = request.body 

        if(!_id){
            return response.status(400).json({
                message : "provide _id ",
                error : true,
                success : false
            })
        }

        const deleteProduct = await ProductModel.deleteOne({_id : _id })

        return response.json({
            message : "Delete successfully",
            error : false,
            success : true,
            data : deleteProduct
        })
    } catch (error) {
        return response.status(500).json({
            message : error.message || error,
            error : true,
            success : false
        })
    }
}

// search product
export const searchProduct = async (request, response) => {
    try {
        let { search = "", page = 1, limit = 10 } = request.query

        page = Number(page)
        limit = Number(limit)

        const query = search
            ? { $text: { $search: search } }
            : {}

        const skip = (page - 1) * limit

        const [data, dataCount] = await Promise.all([
            ProductModel.find(query)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .populate("category subCategory"),

            ProductModel.countDocuments(query)
        ])

        return response.json({
            message: "Product data",
            error: false,
            success: true,
            data,
            totalCount: dataCount,
            totalPage: Math.ceil(dataCount / limit),
            page,
            limit
        })

    } catch (error) {
        console.error("SEARCH ERROR:", error)
        return response.status(500).json({
            message: error.message,
            error: true,
            success: false
        })
    }
}

export const bulkImportProductsController = async (request, response) => {
    try {
        const files = request.files; // Multer handles the files

        if (!files || files.length === 0) {
            return response.status(400).json({
                message: "No files uploaded",
                error: true,
                success: false
            });
        }

        // Group files by their relative path
        const fileMap = {};
        files.forEach(file => {
            const relativePath = file.webkitRelativePath || file.originalname;
            const parts = relativePath.split('/');
            if (parts.length >= 4) { // Main/Category/Subcategory/Product/file
                const categoryName = parts[1];
                const subCategoryName = parts[2];
                const productName = parts[3];
                const fileName = parts[parts.length - 1];

                const key = `${categoryName}/${subCategoryName}/${productName}`;
                if (!fileMap[key]) {
                    fileMap[key] = { images: [], details: null };
                }

                if (fileName === 'details.json') {
                    fileMap[key].details = JSON.parse(file.buffer.toString('utf8'));
                } else if (/\.(jpg|jpeg|png|gif)$/i.test(fileName)) {
                    fileMap[key].images.push(file);
                }
            }
        });

        // Process categories, subcategories, products
        const summary = { added: 0, skipped: 0, failed: 0, details: [] };

        // Collect unique categories and subcategories
        const categories = {};
        const subCategories = {};

        for (const key in fileMap) {
            const [categoryName, subCategoryName] = key.split('/');
            categories[categoryName] = true;
            subCategories[`${categoryName}/${subCategoryName}`] = true;
        }

        // Create categories
        for (const categoryName in categories) {
            let category = await CategoryModel.findOne({ name: categoryName });
            if (!category) {
                category = new CategoryModel({ name: categoryName });
                await category.save();
                summary.details.push(`Created category: ${categoryName}`);
            }
            categories[categoryName] = category._id;
        }

        // Create subcategories
        for (const key in subCategories) {
            const [categoryName, subCategoryName] = key.split('/');
            const categoryId = categories[categoryName];
            let subCategory = await SubCategoryModel.findOne({ name: subCategoryName, category: categoryId });
            if (!subCategory) {
                subCategory = new SubCategoryModel({ name: subCategoryName, category: [categoryId] });
                await subCategory.save();
                summary.details.push(`Created subcategory: ${subCategoryName} under ${categoryName}`);
            }
            subCategories[key] = subCategory._id;
        }

        // Create products
        for (const key in fileMap) {
            const [categoryName, subCategoryName, productName] = key.split('/');
            const categoryId = categories[categoryName];
            const subCategoryId = subCategories[`${categoryName}/${subCategoryName}`];
            const data = fileMap[key];

            if (!data.details) {
                summary.failed++;
                summary.details.push(`Skipped ${productName}: No details.json found`);
                continue;
            }

            // Check if product exists
            const existingProduct = await ProductModel.findOne({ name: data.details.name });
            if (existingProduct) {
                summary.skipped++;
                summary.details.push(`Skipped ${productName}: Product already exists`);
                continue;
            }

            // Upload images
            const imageUrls = [];
            for (const imageFile of data.images) {
                try {
                    const uploadResult = await uploadImageClodinary(imageFile);
                    imageUrls.push(uploadResult.url);
                } catch (error) {
                    console.error(`Failed to upload image ${imageFile.originalname}:`, error);
                }
            }

            // Create product
            const product = new ProductModel({
                name: data.details.name,
                image: imageUrls,
                category: [categoryId],
                subCategory: [subCategoryId],
                unit: data.details.unit || '',
                stock: data.details.stock || 0,
                price: data.details.price,
                discount: data.details.discount || 0,
                description: data.details.description || '',
                more_details: data.details.more_details || {}
            });

            await product.save();
            summary.added++;
            summary.details.push(`Added product: ${data.details.name}`);
        }

        return response.json({
            message: "Bulk import completed",
            data: summary,
            error: false,
            success: true
        });

    } catch (error) {
        console.error("Bulk import error:", error);
        return response.status(500).json({
            message: error.message || error,
            error: true,
            success: false
        });
    }
};
