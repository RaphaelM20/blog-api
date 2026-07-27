const { body, validationResult, matchedData } = require("express-validator");
const bcrypt = require("bcryptjs");
const passport = require("passport");
const prisma = require("../../db/prisma");
const jwt = require("jsonwebtoken");
const { json } = require("express");

const validateSignUp = [
  body("firstName").trim().isAlpha(),
  body("lastName").trim().isAlpha(),
  body("email")
    .trim()
    .isEmail()
    .withMessage("Please enter a valid email address"),
  body("username")
    .trim()
    .matches(/^[a-zA-Z0-9 ]+$/)
    .withMessage("Please include only letters, numbers, and spaces")
    .isLength({ min: 4, max: 20 })
    .withMessage("Name must be between 4 and 20 characters"),
  body("password")
    .trim()
    .isLength({ min: 6, max: 20 })
    .withMessage("Password must be between 6 and 20 characters"),
  body("confirmPass")
    .trim()
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Passwords do not match");
      }
      return true;
    }),
];

const signupPost = [
  validateSignUp,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        errors: errors.array(),
        data: req.body,
      });
    }
    const { firstName, lastName, email, username, password } = matchedData(req);
    const hashedPassword = await bcrypt.hash(password, 10);

    const existingEmail = await prisma.user.findUnique({
      where: { email: email },
    });

    const existingUsername = await prisma.user.findUnique({
      where: { username: username },
    });

    if (existingEmail) {
      return res.status(400).json({
        errors: [{ message: "Email already in use" }],
        data: req.body,
      });
    } else if (existingUsername) {
      return res.status(400).json({
        errors: [{ message: "Username already in use" }],
        data: req.body,
      });
    }

    const newUser = await prisma.user.create({
      data: {
        firstName: firstName,
        lastName: lastName,
        email: email,
        username: username,
        password: hashedPassword,
      },
    });

    const token = jwt.sign({ id: newUser.id }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    return res.status(201).json({ token: token });
  },
];

async function loginPost(req, res) {
  const token = jwt.sign({ id: req.user.id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
  return res.json({ token: token });
}

//posts

async function readAllPosts(req, res) {
  const posts = await prisma.post.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
    include: {
      likes: true,
    },
  });
  return res.json(posts);
}

async function getAuthorPosts(req, res) {
  const posts = await prisma.post.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      likes: true,
    },
  });
  return res.json(posts);
}

async function readOnePost(req, res) {
  const post = await prisma.post.findUnique({
    where: { id: parseInt(req.params.id) },
    include: {
      likes: true,
      user: {
        select: {
          firstName: true,
          lastName: true,
          username: true,
        },
      },
    },
  });

  if (!post || !post.isPublished) {
    return res.status(404).json({ message: "Post not found" });
  }
  return res.json(post);
}

async function createPost(req, res) {
  if (!req.user.isAuthor) {
    return res.status(403).json({ message: "Not Authorized" });
  }

  const post = await prisma.post.create({
    data: {
      title: req.body.title,
      content: req.body.content,
      userId: req.user.id,
    },
  });

  return res.json(post);
}

async function updatePost(req, res) {
  const post = await prisma.post.findUnique({
    where: { id: parseInt(req.params.id) },
  });

  if (!post) {
    return res.status(404).json({ message: "Post not found" });
  }

  if (post.userId !== req.user.id) {
    return res.status(403).json({ message: "Not authorized" });
  }

  const updatedPost = await prisma.post.update({
    where: { id: parseInt(req.params.id) },
    data: {
      title: req.body.title,
      content: req.body.content,
    },
  });

  return res.json(updatedPost);
}

async function deletePost(req, res) {
  const post = await prisma.post.findUnique({
    where: { id: parseInt(req.params.id) },
  });

  if (!post) {
    return res.status(404).json({ message: "Post not found" });
  }

  if (post.userId !== req.user.id) {
    return res.status(403).json({ message: "Not authorized " });
  }

  const deletedPost = await prisma.post.delete({
    where: { id: parseInt(req.params.id) },
  });

  return res.json(deletedPost);
}
//comments

async function commentsGet(req, res) {
  const comments = await prisma.comment.findMany({
    where: { postId: parseInt(req.params.id) },
    include: {
      likes: true,
    },
  });
  return res.json(comments);
}

async function createComment(req, res) {
  const comment = await prisma.comment.create({
    data: {
      userId: req.user.id,
      postId: parseInt(req.params.id),
      content: req.body.content,
    },
  });

  return res.json(comment);
}

async function deleteComment(req, res) {
  const comment = await prisma.comment.findUnique({
    where: { id: parseInt(req.params.commentId) },
  });

  if (!comment) {
    return res.status(404).json({ message: "Comment not found" });
  }

  if (comment.userId !== req.user.id) {
    return res.status(403).json({ message: "Not authorized" });
  }

  const deletedComment = await prisma.comment.delete({
    where: { id: parseInt(req.params.commentId) },
  });

  return res.json(deletedComment);
}

//publish post

async function getDrafts(req, res) {
  const drafts = await prisma.post.findMany({
    where: {
      isPublished: false,
      userId: req.user.id,
    },
  });
  return res.json(drafts);
}

async function publishPost(req, res) {
  const post = await prisma.post.findFirst({
    where: { isPublished: false, id: parseInt(req.params.id) },
  });

  if (!post) {
    return res.status(404).json({ message: "Post not found" });
  }

  if (post.userId !== req.user.id) {
    return res.status(403).json({ message: "Not authorized" });
  }

  const publishedPost = await prisma.post.update({
    where: {
      id: parseInt(req.params.id),
    },
    data: { isPublished: true },
  });

  return res.json(publishedPost);
}

async function unpublishPost(req, res) {
  const post = await prisma.post.findFirst({
    where: { id: parseInt(req.params.id) },
  });

  if (!post) {
    return res.status(404).json({ message: "Post not found" });
  }

  if (post.userId !== req.user.id) {
    return res.status(403).json({ message: "Not authorized" });
  }

  const unpublishedPost = await prisma.post.update({
    where: {
      id: parseInt(req.params.id),
    },
    data: { isPublished: false },
  });

  return res.json(unpublishedPost);
}

//likes

async function likePost(req, res) {
  const like = await prisma.like.create({
    data: {
      userId: req.user.id,
      postId: parseInt(req.params.id),
    },
  });
  return res.json(like);
}

async function unlikePost(req, res) {
  const like = await prisma.like.deleteMany({
    where: {
      userId: req.user.id,
      postId: parseInt(req.params.id),
    },
  });
  return res.json(like);
}

async function likeComment(req, res) {
  const like = await prisma.like.create({
    data: {
      userId: req.user.id,
      commentId: parseInt(req.params.commentId),
    },
  });
  return res.json(like);
}

async function unlikeComment(req, res) {
  const like = await prisma.like.deleteMany({
    where: {
      userId: req.user.id,
      commentId: parseInt(req.params.commentId),
    },
  });
  return res.json(like);
}

module.exports = {
  signupPost,
  loginPost,
  readAllPosts,
  getAuthorPosts,
  readOnePost,
  createPost,
  updatePost,
  deletePost,
  commentsGet,
  createComment,
  deleteComment,
  getDrafts,
  publishPost,
  unpublishPost,
  likePost,
  unlikePost,
  likeComment,
  unlikeComment,
};
