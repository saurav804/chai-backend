import dotenv from "dotenv"; 
import connectDB from "./db/index.js"; 
dotenv.config({ 
path: "./.env", 
}); 
connectDB()
.then(()=>{
    app.listen(process.env.port || 8000,()=>{
        console.log(`server is running at port: ${process.env.port}`);
    })
})
.catch((err)=>{
    console.log("conncetion to mongodb failed ",err);
})
