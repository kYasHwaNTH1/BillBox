import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface RegisterResponse {
  token:string;
  role: string;
  message?: string;
}

const Signup: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: "",
    role:"",
    email: "",
    password: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const { setToken, setRole , setUsername} = useAuth();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    
    try {
      const response = await axios.post<RegisterResponse>('http://localhost:5050/api/register', form);
      
      if (response.status === 201) {
        const {token} = response.data;
        const { role } = response.data;
        setToken(token);
        setRole(role);
        setUsername(form.username)
        if (role === 'customer') {
          navigate('/customer-dashboard');
        } else {
          navigate('/vendor/registration');
        }
      }
    } catch (error: any) {
      console.error('Error registering user', error.response?.data || error.message);
    }
  };
  

  return (
    <div style={{ maxWidth: 400, margin: "40px auto", padding: 24, border: "1px solid #eee", borderRadius: 8, background: "#fff" }}>
      <h2 style={{ textAlign: "center", marginBottom: 24 }}>Sign Up</h2>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 16 }}>
          <label htmlFor="username" style={{ display: "block", marginBottom: 4 }}>Username</label>
          <input
            type="text"
            id="username"
            name="username"
            value={form.username}
            onChange={handleChange}
            required
            style={{ width: "100%", padding: 8, borderRadius: 4, border: "1px solid #ccc" }}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label htmlFor="email" style={{ display: "block", marginBottom: 4 }}>Email</label>
          <input
            type="email"
            id="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            required
            style={{ width: "100%", padding: 8, borderRadius: 4, border: "1px solid #ccc" }}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label htmlFor="email" style={{ display: "block", marginBottom: 4 }}>Role</label>
          <input
            type="role"
            id="role"
            name="role"
            value={form.role}
            onChange={handleChange}
            required
            style={{ width: "100%", padding: 8, borderRadius: 4, border: "1px solid #ccc" }}
          />
        </div>
        <div style={{ marginBottom: 24 }}>
          <label htmlFor="password" style={{ display: "block", marginBottom: 4 }}>Password</label>
          <input
            type="password"
            id="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            required
            style={{ width: "100%", padding: 8, borderRadius: 4, border: "1px solid #ccc" }}
          />
        </div>
        <button type="submit" style={{ width: "100%", padding: 10, borderRadius: 4, background: "#2563eb", color: "#fff", border: "none", fontWeight: 600 }}>
          Sign Up
        </button>
        {submitted && (
          <div style={{ marginTop: 16, color: "green", textAlign: "center" }}>
            Signup form submitted! (No backend yet)
          </div>
        )}
      </form>
    </div>
  );
};

export default Signup;
