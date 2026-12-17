import {asyncHandler} from '../utils/asyncHandler.js';
import{Apierror} from'../utils/Apierror.js';
import{User} from '../models/user.models.js' // point of contact with mongodb
import{uploadOnCloudinary} from "../utils/cloudinary.js"
import{Apiresponse} from "../utils/Apiresponse.js"
import jwt from "jsonwebtoken"

const generateaccessandrefreshtokens= async(userId)=>{
    try{
        const user= await User.findById(userId) // object ka id jo mongodb ne diya tha uske corress ke User ko fetch karenge
        const accesstoken= user.generateAccessToken()
        const refreshtoken=user.generateRefreshToken()

        user.refreshtoken= refreshtoken   // user ke andar refreshtoken wali field mein jo abhi refreshtoken ki value aayi after connecting to mongo db we will store tht
        await user.save({validateBeforeSave:false}) // saving this info of user (refreshtoken ALONE) and rest all field empty for a while , if required fields then for them validatebeforeacces :false will ignore them
        return {accesstoken, refreshtoken}
    }
    catch(error){
        throw new Apierror(500,"Something went wrong while generting and refreshing tokens")
    }
}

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


    // 1. Get user details from frontend
    const{fullName, email, username,password}=req.body // for data coming from json,form but not from url, req.body mein sara data store kar lenge
    console.log("email",email);
    // if(fullName===""){
    //     throw new Apierror(400,"fullname is required");
    // }
    // 2. Validation - ensure no field is empty
    if(
        [fullName,email,username,password].some((field)=>
            field?.trim()==="")
    ){
        throw new Apierror(400,"All fields are required")
    }
    // 3. Check if user already exists (added `await`)
    const existedUser= User.findOne({
        $or:[{username},{email}]
    })
    if(existedUser){
        throw new Apierror(409,"already exists")
    }
    // 4. Get local file paths from Multer (fixed spelling to `coverImage`)
    const avatarLocalpath= req.files?.avatar[0]?.path;
    const coverImageLocalpath= req.files?.coverIamge[0]?.path;

    if(!avatarLocalpath){
        throw new Apierror(400,"Avatar file is Required");
    }
    // 5. Upload files to Cloudinary
    const avatar= await uploadOnCloudinary(avatarLocalpath)
    const coverimage= await uploadOnCloudinary(coverImageLocalpath)
    if(!avatar){
        throw new Apierror(400, "avatar is required")
    }
    // 6. Create user entry in DB
    const user= await User.create({
        fullName,
        avatar:avatar.url,
        coverimage: coverimage?.url || "",
        email,
        password,
        username:username.toLowerCase()

    })
    // 7. Fetch created user without password and refreshToken
    const CreatedUser= await User.findById(user._id).select( // for each entry mongo db provides _id
        "-password -refreshToken" // removing these two fields , fiels are coming from user model decalres in models/ usermodels.js 
    )
    if(!CreatedUser){
        throw new Apierror(500,"something went wrong while registering the user")
    }
// 8. Return response
    return res.status(201).json(
        new Apiresponse(200,CreatedUser,"user registered Successfully")
    )

})

const loginUser= asyncHandler(async(req,res)=>{
    // req.body->data
    //username or email
    // find the user
    // password check
    // access and refresh token
    // send cookie

    const{email,username,password}= req.body
    if(!(username || email)){
        throw Apierror(400,"username or password is required")
    }
    const user= User.findOne({
        $or: [{username}, {email}]
    })
    if(!user){
        throw Apierror(404, "User not found")
    }
    const isPasswordValid= await user.isPasswordCorrect(password)
    if (!isPasswordValid){
        throw new Apierror(401,"Invalid User Credentials")
    }

    const{accessToken, refreshToken}= await generateaccessandrefreshtokens(user._id)
    const loggedInUser= await User.findById(user._id)
    .select("-password -refreshToken")

    const options={
        httpOnly:true,
        secure:true
    }
    return res
    .status(200)
    .cookie("accessToken",accessToken,options)
    .cookie("refreshToken",refreshToken,options)
    .json(
        new Apiresponse(
            200,
            {
                user:accessToken, loggedInUser,refreshToken // jo starting mein user variable mein data iye usme access token and refresh token thodi tha wo to baad mein generate kiye hain
            },
            "User logged in successfully"
        )
    )
    
})

const logout=asyncHandler(async(req,res)=>{
    await User.findByIdAndUpdate(
        req.user._id,{ // user ka details nhi tha isliye tokens ke madad se phle user fetch kiye then req.user mein user daal diye in authenticationmiddleware
            $set:{
                refreshToken:undefined
            }
        },
        {
            new:true
        }
    )
    const options={
        httpOnly:true,
        secure:true
    }
    return res
    .status(200)
    .clearCookie("accessToken",options)
    .clearCookie("refreshToken",options)
    .json(new Apiresponse(200,{},"User logged Out Successfully"))
})

const refreshAccesstoken = asyncHandler(async (req, res) => {   // seeauthentication middlware made for logout, understand the comparison part , read lec 16 pdf
  const incomingrefreshtoken = req.cookies.refreshToken || req.body.refreshToken;
  if (!incomingrefreshtoken) {
    throw new Apierror(401, "Unauthorized request");
  }

  try {
    const decodedtoken = jwt.verify(
      incomingrefreshtoken,
      process.env.REFRESH_TOKEN_SECRET
    ); // incomingrefreshtoken to user is encrypted and the one stored in db is in raw form

    const user = await User.findById(decodedtoken?._id); // the refresh token made by user seeschema there it has the id
    if (!user) {
      throw new Apierror(401, "Invalid Refresh Token");
    }
    if (incomingrefreshtoken !== user?.refreshToken) {
      throw new Apierror(401, "Refresh token is expired or used");
    }
    const options = {
      httpOnly: true,
      Secure: true,
    };
    const { accessToken, newrefreshToken } =
      await generateaccessandrefreshtokens(user._id);

    return res
      .status(200)
      .cookies("accessToken", accessToken, options)
      .cookies("refreshToken", newrefreshToken, options)
      .json(
        new Apiresponse(
          200,
          { accessToken, refreshToken: newrefreshToken },
          "Acess Token Refreshed"
        )
      );
  } catch (error) {
    throw new Apierror(401, error?.message || "Invalid refresh token");
  }
});

const changepassword= asyncHandler(async(req,res)=>{
    const {oldpassword, newpassword}= req.body
    const user= User.findById(req.user._id)
    const isPasswordCorrect= await user.isPasswordCorrect(oldpassword)
    if(!isPasswordCorrect){
        throw new Apierror(400,"Incorrect old password")
    }
    user.password=newpassword
    await user.save({validateBeforeSave:false})
    return res.
    status(200).
    json( new Apiresponse(200,{},"Password changed"))
})

const getCurrentUser= asyncHandler(async(req,res)=>{
    return res.status(200).json(200,req.user,"current user-fetched successfully")
})

const updateaccountdetails= asyncHandler(async(req,res)=>{
    const{fullName,email}= req.body
    if(!(fullName ||email)){
        throw new Apierror(400,"All fields are required")
    }
    const user= User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                fullName,
                email:email
            }
        },
        {
            new:true
        }
    ).select("-password")
    return 
    res.status(200)
    .json(new Apiresponse(200,user,"Account details updated Successfully"))
})

// 2miidleware required 1 st )for takeing it and uploading via multer and 2nd) updating files(images and all) only those who are logged in 

const updateUserAvatar= asyncHandler(async(req,res)=>{
    const avatarlocalpath= req.file?.path
    if(!avatarlocalpath){
        throw new Apierror(400,"Avatar is missing")
    }
    const avatar=await uploadOnCloudinary(avatarlocalpath)
    if(!avatar.url){
        throw new Apierror(400,"Error while Uploading")
    }
    const user=await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                avatar:avatar.url
            }
            
        },
        {new:true}
    ).select("-password")
    return res.status(200)
    .json(200,user,"User Avatar updated Successfully")

})
const updateUserImage= asyncHandler(async(req,res)=>{
    const UserImagelocalpath= req.file?.path
    if(!UserImagelocalpath){
        throw new Apierror(400,"UserImage is missing")
    }
    const UserImage=await uploadOnCloudinary(UserImagelocalpath)
    if(!UserImage.url){
        throw new Apierror(400,"Error while Uploading")
    }
    const user=await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                UserImage:UserImage.url
            }
            
        },
        {new:true}
    ).select("-password")
    return res.status(200)
    .json(
        new Apiresponse(200,user,"CoverImage updated Successfully")
    )


})

const getUserChannelProfile = asyncHandler(async (req, res) => { // read flow flow of all these from pdf lec20
  const { username } = req.params;

  if (!username?.trim()) {
    throw new Apierror(400, "username is missing");
  }

  const channel = await User.aggregate([
    {
      $match: {
        username: username?.toLowerCase(),
      },
    },
    {
      $lookup: {
        from: "subscriptions",
        localField: "_id",
        foreignField: "channel",
        as: "subscribers",
      },
    },
    {
      $lookup: {
        from: "subscriptions",
        localField: "_id",
        foreignField: "subscriber",
        as: "subscribedTo",
      },
    },
    {
      $addFields: {
        subscribersCount: {
          $size: "$subscribers",
        },
        channelsSubscribedToCount: {
          $size: "$subscribedTo",
        },
        isSubscribed: {
          $cond: {
            if: { $in: [req.user?._id, "$subscribers.subscriber"] },
            then: true,
            else: false,
          },
        },
      },
    },
    {
      $project: {
        fullName: 1,
        username: 1,
        subscribersCount: 1,
        channelsSubscribedToCount: 1,
        isSubscribed: 1,
        avatar: 1,
        coverImage: 1,
        email: 1,
      },
    },
  ]);

  if (!channel?.length) {
    throw new Apierror(404, "channel does not exist");
  }

  return res
    .status(200)
    .json(
      new Apiresponse(200, channel[0], "User channel fetched successfully")
    );
});

export { registerUser, loginUser, logout,refreshAccesstoken,changepassword,getCurrentUser,updateaccountdetails,updateUserAvatar,updateUserImage };
