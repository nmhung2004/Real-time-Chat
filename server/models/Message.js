import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
    chatId: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", required: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: false },
    image: { type: String, required: false }, // URL or path to the image
    messageType: { type: String, enum: ['text', 'image', 'mixed'], default: 'text' },
    readAt: { type: Date, default: null },
}, {
    timestamps: true
});

const Message = mongoose.model("Message", messageSchema);

export default Message;