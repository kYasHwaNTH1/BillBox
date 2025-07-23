import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import './aws-config' // Initialize AWS Amplify

createRoot(document.getElementById("root")!).render(<App />);
