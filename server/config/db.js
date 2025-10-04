import mongoose from "mongoose";

// Function to connect to MongoDB
export const connectDB = async () => {
    
    mongoose.connection.on("connected", () => console.log("MongoDB connected successfully"));

    await mongoose.connect(`${process.env.MONGODB_URI}/chat-realtime`)

}
export default connectDB;