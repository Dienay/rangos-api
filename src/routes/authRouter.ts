import { Router } from 'express';
import AuthController from '@/controllers/authController';
import { usersUpload } from '@/config/multer';

export const authRouter = Router();

const { signup, login } = AuthController;
authRouter.post('/signup', usersUpload.single('avatar'), signup);
authRouter.post('/login', login);
