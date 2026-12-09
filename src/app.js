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
export{app}