const asyncHandler = (requestHandler) => {
    return (req, res, next) => { // if resolve then passed to next
        Promise.resolve(requestHandler(req, res, next)).catch((err) => next(err))
    }
}

export { asyncHandler }

/* 
// Alternative try-catch wrapper approach shown in the video:
const asyncHandler = (fn) => async (req, res, next) => {
    try {
        await fn(req, res, next)
    } catch (error) {
        res.status(error.code || 500).json({
            success: false,
            message: error.message
        })
    }
}
*/