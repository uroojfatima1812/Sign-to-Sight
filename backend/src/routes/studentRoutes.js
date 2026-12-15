import { Router } from 'express';
import * as notes from '../controllers/noteController.js';
import { authorize } from '../middleware/auth.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listNotesRules, noteIdRules, saveNoteRules, updateNoteRules } from '../validators/noteValidators.js';

// Reader features: personal notes/bookmarks and the home-page summary. Everything here is private to the signed-in person.
const router = Router();
router.use(protect);
router.get('/summary', notes.summary);
router.get('/notes', validate(listNotesRules), notes.list);
router.post('/notes', validate(saveNoteRules), notes.save);
router.patch('/notes/:id', validate(updateNoteRules), notes.update);
router.delete('/notes/:id', validate(noteIdRules), notes.remove);

export default router;
