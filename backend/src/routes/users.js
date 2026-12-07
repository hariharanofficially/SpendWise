import { Router } from 'express';
import * as controller from '../controllers/users.js';

export const users = Router();

users.get('/profile', controller.getProfile);
users.put('/profile', controller.updateProfile);
users.put('/preferences', controller.updatePreferences);
