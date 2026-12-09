class Apierror extends Error{
    constructor(
        statusCode,
        message="something went wrong",
        errors=[],
        stack=""
    ){
        super(message)
        this.statusCode= statusCode
        this.data=null
        this.message= message
        this.success=false
        this.errors=errors
        if (stack) {  //If a custom stack string was passed in, it uses that; otherwise, Error.captureStackTrace(this, this.constructor) automatically records the exact line in your controller where new ApiError(...) was thrown (excluding the ApiError constructor itself from cluttering the trace).
            this.stack = stack
        } else {
            Error.captureStackTrace(this, this.constructor) 
        }
    }
   
}
 export{Apierror}