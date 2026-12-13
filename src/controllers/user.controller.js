import {asyncHandler} from '../utils/asyncHandler.js';
import{Apierror} from'../utils/Apierror.js';
import{User} from '../models/user.models.js' // point of contact with mongodb
import{uploadOnCloudinary} from "../utils/cloudinary.js"
import{Apiresponse} from "../utils/Apiresponse.js"

const registerUser= asyncHandler(async(req,res) =>{
    // get user detail from front end 
    // validation- not empty
    // check if user already exists or not:username or email
    // check for images, avataar
    // upload them to cloudinary
    // create user object- create entry in db
    // remove password and refresh token field
    // check for user creation
    // return res
    const{fullName, email, username,password}=req.body // for data coming from json,form but not from url, req.body mein sara data store kar lenge
    console.log("email",email);
    // if(fullName===""){
    //     throw new Apierror(400,"fullname is required");
    // }
    if(
        [fullName,email,username,passsword].some((field)=>
            field?.trim()==="")
    ){
        throw new Apierror(400,"All fields are required")
    }

    const existedUser= User.findOne({
        $or:[{username},{email}]
    })
    if(existedUser){
        throw new Apierror(409,"already exists")
    }

    const avatarLocalpath= req.files?.avatar[0]?.path;
    const coverImageLocalpath= req.files?.coverIamge[0]?.path;

    if(!avatarLocalpath){
        throw new Apierror(400,"Avatar file is Required");
    }
    const avatar= await uploadOnCloudinary(avatarLocalpath)
    const coverimage= await uploadOnCloudinary(coverImageLocalpath)
    if(!avatar){
        throw new Apierror(400, "avatar is required")
    }
    const user= await User.create({
        fullName,
        avatar:avatar.url,
        coverimage: coverimage?.url || "",
        email,
        password,
        username:username.toLowerCase()

    })
    const CreatedUser= await User.findById(user._id).select( // for each entry mongo db provides _id
        "-password -refreshToken" // removing these two fields , fiels are coming from user model decalres in models/ usermodels.js 
    )
    if(!CreatedUser){
        throw new Apierror(500,"something went wrong while registering the user")
    }

    return res.status(201).json(
        new Apiresponse(200,CreatedUser,"user registered Successfully")
    )

})

export{
    registerUser,
}