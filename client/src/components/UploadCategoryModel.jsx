import React, { useState } from "react";
import { IoClose } from "react-icons/io5";
import uploadImage from "../utils/UploadImage";
import Axios from "../utils/Axios";
import SummaryApi from "../common/SummaryApi";
import toast from "react-hot-toast";
import AxiosToastError from "../utils/AxiosToastError";

const UploadCategoryModel = ({ close, fetchData }) => {
    const [data, setData] = useState({
        name: "",
        image: "",
    });

    const [loading, setLoading] = useState(false);

    const handleOnChange = (e) => {
        const { name, value } = e.target;

        setData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!data.name || !data.image) {
            toast.error("Category name and image are required");
            return;
        }

        try {
            setLoading(true);

            const response = await Axios({
                ...SummaryApi.addCategory,
                data: data,
            });

            if (response?.data?.success) {
                toast.success(response.data.message);
                close();
                fetchData();
            } else {
                toast.error("Failed to add category");
            }
        } catch (error) {
            AxiosToastError(error);
        } finally {
            setLoading(false);
        }
    };

    const handleUploadCategoryImage = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            setLoading(true);

            const response = await uploadImage(file);

            // 🔐 crash-proof access
            const imageUrl = response?.data?.data?.url;

            if (!imageUrl) {
                throw new Error("Image upload failed");
            }

            setData((prev) => ({
                ...prev,
                image: imageUrl,
            }));

            toast.success("Image uploaded");
        } catch (error) {
            AxiosToastError(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="fixed inset-0 p-4 bg-neutral-800 bg-opacity-60 flex items-center justify-center z-50">
            <div className="bg-white max-w-4xl w-full p-4 rounded">
                <div className="flex items-center justify-between">
                    <h1 className="font-semibold">Add Category</h1>
                    <button onClick={close}>
                        <IoClose size={25} />
                    </button>
                </div>

                <form className="my-3 grid gap-3" onSubmit={handleSubmit}>
                    <div className="grid gap-1">
                        <label htmlFor="categoryName">Name</label>
                        <input
                            id="categoryName"
                            type="text"
                            name="name"
                            value={data.name}
                            onChange={handleOnChange}
                            placeholder="Enter category name"
                            className="bg-blue-50 p-2 border rounded outline-none"
                        />
                    </div>

                    <div className="grid gap-2">
                        <p>Image</p>

                        <div className="flex gap-4 flex-col lg:flex-row items-center">
                            <div className="border bg-blue-50 h-36 w-full lg:w-36 flex items-center justify-center rounded">
                                {data.image ? (
                                    <img
                                        src={data.image}
                                        alt="category"
                                        className="w-full h-full object-scale-down"
                                    />
                                ) : (
                                    <p className="text-sm text-neutral-500">
                                        No Image
                                    </p>
                                )}
                            </div>

                            <label htmlFor="uploadCategoryImage">
                                <div
                                    className={`px-4 py-2 rounded border font-medium cursor-pointer ${
                                        !data.name
                                            ? "bg-gray-300"
                                            : "border-primary-200 hover:bg-primary-100"
                                    }`}
                                >
                                    {loading ? "Uploading..." : "Upload Image"}
                                </div>
                                <input
                                    id="uploadCategoryImage"
                                    type="file"
                                    accept="image/*"
                                    disabled={!data.name}
                                    onChange={handleUploadCategoryImage}
                                    className="hidden"
                                />
                            </label>
                        </div>
                    </div>

                    <button
                        disabled={!data.name || !data.image || loading}
                        className={`py-2 font-semibold rounded ${
                            data.name && data.image
                                ? "bg-primary-200 hover:bg-primary-100"
                                : "bg-gray-300"
                        }`}
                    >
                        {loading ? "Saving..." : "Add Category"}
                    </button>
                </form>
            </div>
        </section>
    );
};

export default UploadCategoryModel;
