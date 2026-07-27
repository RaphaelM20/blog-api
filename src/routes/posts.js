const { Router } = require("express");
const router = Router();
const indexController = require("../controllers/indexController");
const passport = require("passport");

router.get("/posts", indexController.readAllPosts);

router.get(
  "/posts/author",
  passport.authenticate("jwt", { session: false }),
  indexController.getAuthorPosts,
);

router.get(
  "/posts/drafts",
  passport.authenticate("jwt", { session: false }),
  indexController.getDrafts,
);

router.get("/posts/:id", indexController.readOnePost);

router.post(
  "/posts",
  passport.authenticate("jwt", { session: false }),
  indexController.createPost,
);

router.put(
  "/posts/:id",
  passport.authenticate("jwt", { session: false }),
  indexController.updatePost,
);

router.delete(
  "/posts/:id",
  passport.authenticate("jwt", { session: false }),
  indexController.deletePost,
);

router.put(
  "/posts/:id/publish",
  passport.authenticate("jwt", { session: false }),
  indexController.publishPost,
);

router.put(
  "/posts/:id/unpublish",
  passport.authenticate("jwt", { session: false }),
  indexController.unpublishPost,
);

module.exports = router;
