import React, { useState, useEffect } from 'react'
import { toast } from 'react-toastify';
import axios from 'axios';
import { registerRoute, loginRoute } from '../utils/APIRoutes';
import { useAuth } from '../context/AuthContext';
import { saveUserData } from '../utils/authUtils';

const Login = () => {
    const [currState, setCurrState] = useState("Login")
    const [loading, setLoading] = useState(false);
    const { login, isAuthenticated } = useAuth();

    const [values, setValues] = useState({
        username: "",
        email: "",
        password: "",
        confirmPassword: ""
    })



    // Check if user is already logged in
    useEffect(() => {
        if (isAuthenticated) {
            // User is already logged in, redirect to chat
            window.location.href = '/chat';
        }
    }, [isAuthenticated]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        
        try {
            if (handleValidation()) {
                const { email, username, password } = values;
                
                if (currState === "Sign up") {
                    // Handle Signup
                    const { data } = await axios.post(registerRoute, {
                        username,
                        email,
                        password
                    });
                    
                    if (data.success) {
                        toast.success("Account created successfully!");
                        // Save user data to localStorage and update context
                        saveUserData(data.data.user, data.data.token);
                        login(data.data.user);
                        // Redirect to chat
                        window.location.href = '/chat';
                    }
                } else {
                    // Handle Login
                    const { data } = await axios.post(loginRoute, {
                        username,
                        password
                    });
                    
                    if (data.success) {
                        toast.success("Login successful!");
                        // Save user data to localStorage and update context
                        saveUserData(data.data.user, data.data.token);
                        login(data.data.user);
                        // Redirect to chat
                        window.location.href = '/chat';
                    }
                }
            }
        } catch (error) {
            console.error('Authentication error:', error);
            if (error.response?.data?.message) {
                toast.error(error.response.data.message);
            } else {
                toast.error("An error occurred. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    }

    const handleValidation = () => {
        const { password, confirmPassword, username, email } = values;
        
        if (currState === "Sign up") {
            // Validation for signup
            if (password !== confirmPassword) {
                toast.error("Password and confirm password should be same.");
                return false;
            } else if (username.length <= 3) {
                toast.error("Username should be greater than 3 characters.");
                return false;
            } else if (email === "") {
                toast.error("Email is required.");
                return false;
            } else if (password.length < 6) {
                toast.error("Password should be at least 6 characters.");
                return false;
            }
        } else {
            // Validation for login
            if (username === "") {
                toast.error("Username or Email is required.");
                return false;
            } else if (password === "") {
                toast.error("Password is required.");
                return false;
            }
        }
        return true;
    }

    const handleChange = (e) => {
        setValues({ ...values, [e.target.name]: e.target.value })
    }

    const switchMode = (mode) => {
        setCurrState(mode);
        // Clear form when switching modes
        setValues({
            username: "",
            email: "",
            password: "",
            confirmPassword: ""
        });
    }

    return (
        <form onSubmit={(e => handleSubmit(e))} className='bg-blue-300 flex flex-col justify-center items-center h-screen gap-3 rounded-2xl'>
            <div className='bg-white border p-4 rounded-3xl'>
                <h2 className='text-2xl font-semibold text-center mt-3'>{currState}</h2>
                <div className='block p-4 rounded-lg shadow-lg bg-white max-w-sm gap-4'>
                    <input className='border w-full items-center mt-2 p-2 rounded-2xl' type="text" name="username" placeholder='Username or Email' value={values.username} onChange={handleChange} required />
                    {currState === "Sign up" ? <input className='border w-full items-center mt-2 p-2 rounded-2xl' type="email" name="email" placeholder='Email' value={values.email} onChange={handleChange} required /> : null}
                    <input className='border w-full items-center mt-2 p-2 rounded-2xl' type="password" name="password" placeholder='Password' value={values.password} onChange={handleChange} required />
                    {currState === "Sign up" ? <input className='border w-full items-center mt-2 p-2 rounded-2xl' type="password" name="confirmPassword" placeholder='Confirm Password' value={values.confirmPassword} onChange={handleChange} required /> : null}
                    {currState === "Login" ? <a className='text-blue-400 underline mt-1' href="">Forgot password?</a> : null}
                    {currState === "Sign up" ? (
                        <p className='mt-1'>Already have account? <span className='text-blue-400 underline cursor-pointer' onClick={() => switchMode("Login")}>Login</span></p>
                    ) : (
                        <p className='mt-1'>Create new account? <span className='text-blue-400 underline cursor-pointer' onClick={() => switchMode("Sign up")}>Sign up</span></p>
                    )}
                    <div className='flex justify-center items-center mt-2'>
                        <button 
                            className='bg-blue-600 border-black m-2 p-3 rounded-2xl cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed' 
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? "Processing..." : (currState === "Sign up" ? "Sign up" : "Login")}
                        </button>
                    </div>
                </div>
            </div>
        </form>
    )
}

export default Login