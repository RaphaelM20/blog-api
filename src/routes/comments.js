const { Router } = require("express");
const router = Router();
const indexController = require("../controllers/indexController");
const passport = require("passport");

router.get("/posts/:id/comments", indexController.commentsGet);

router.post(
  "/posts/:id/comments",
  passport.authenticate("jwt", { session: false }),
  indexController.likeComment,
);

router.delete(
  "/posts/:id/comments/:commentId",
  passport.authenticate("jwt", { session: false }),
  indexController.unlikeComment
);

module.exports = router;