import { asyncHandler } from "../utils/asyncHandler.js";
import { Apierror } from "../utils/Apierror.js";
import jwt from "jsonwebtoken";
import { User } from "../models/user.models.js";
export const VerifyJWT = asyncHandler(async (req, res) => {
  try {
    const token =
      req.cookies?.accessToken ||
      req.header("Authorization")?.replace("Bearer", "");
    if (!token) {
      throw new Apierror(401, "Unauthorized person");
    }
    // token koi bhi generate kara skata and value insert karwa sakta but verify kewal wohi kar sakta jiske paas secret hoga
    const decodedtoken = jwt.verify(token, ACCESS_TOKEN_SECRET);
    const user = await User.findById(decodedtoken?._id).select(
      "-password -refreshToken"
    );
    if (!user) {
      throw new Apierror(401, "Invalid Access Token");
    }
    req.user = user;
    next();
  } catch (error) {
    throw new Apierror(401, error?.message|| "Invalid Access Token")

  }
});
