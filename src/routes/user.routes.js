import {Router } from "express";
import {registerUser,loginUser,logout,refreshAccesstoken} from "../controllers/user.controller.js"
import{upload} from"../middlewares/multer.middleware.js"
import { VerifyJWT } from "../middlewares/authentication.Middlewares.js";

const router =Router()
router.route("/register").post(   // middleware inserted in between of routes and controller (jane se pahle milke jaana)
    upload.fields([
        {
            name:"avatar",
            maxCount:1
        },
        {
            name:"coverimage",
            maxCount:1
        }
    ]),
    registerUser)
router.route("/login").post(loginUser)

// secured routes

router.route("/logout").post(VerifyJWT, logout)

router.route("/refresh-token").post(refreshAccesstoken)
export default router
