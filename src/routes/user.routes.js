import {Router } from "express";
import {registerUser} from "../controllers/user.controller.js"
import{upload} from"../middlewares/multer.middleware.js"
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

export default router
