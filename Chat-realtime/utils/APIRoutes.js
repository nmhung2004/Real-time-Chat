const host = "http://localhost:5000";

// Authentication routes
export const registerRoute = `${host}/api/auth/signup`;
export const loginRoute = `${host}/api/auth/login`;
export const authProfileRoute = `${host}/api/auth/profile`;
export const logoutRoute = `${host}/api/auth/logout`;

// Profile routes
export const profileRoute = `${host}/api/profile`;
export const publicProfilesRoute = `${host}/api/profile/public`;

// User routes
export const usersRoute = `${host}/api/users`;
export const userSearchRoute = `${host}/api/users/search`;
export const userStatusRoute = `${host}/api/users/status`;

// Chat routes
export const chatUserRoute = `${host}/api/chat/user`;
export const chatMessagesRoute = (chatId) => `${host}/api/chat/${chatId}/messages`;
export const chatSendRoute = `${host}/api/chat/send`;
export const chatEnsureRoute = `${host}/api/chat/ensure-chat`;
export const chatMediaRoute = (chatId) => `${host}/api/chat/${chatId}/media`;