import express from "express"
import cors from "cors"
import cookieParser from "cookieParser"

const app= express()// switching on express
app.use(cors({
    origin:process.env.CORS_ORIGIN,
    crediantials:true
})) // connects the frontend and backend by whitelisting the origin only url to backend
app.use(express.json({limit:"16kb"}))
app.use(express.urlencoded({extended:true , limit:"16kb"})) // to provide custmoized option we use {} inside these factory function
app.use(cookieParser())
app.use(express.static("Public"))

// router import
import userRouter from './routes/user.routes.js'
//routes declaration
app.use("/api/v1/users",userRouter)
// we use get when router is within the same file here our router is defined in other file which we are involking at last
// http://localhost:8000/api/v1/users/register

export{app}