/**
 * Envoie la vidéo privée d'une séance dans Firebase Storage (dossier seances/, lisible par les admins seulement :
 * le public la reçoit en lien signé, par la fonction « seance », quand la séance est ouverte pour lui).
 * À lancer UNE fois par séance, avec l'accord de Papa Moussa, au moment de la mise en ligne :
 *   FIREBASE_SERVICE_ACCOUNT='…' node scripts/seance-video-envoyer.cjs <fichier.mp4> <chemin dans Storage>
 * Exemple : … "Claude outputs/seances/production/E02/e02-les-coachs-m-ont-ouvert-les-yeux.mp4" seances/e02-les-coachs-m-ont-ouvert-les-yeux.mp4
 * --essai : n'envoie rien, dit seulement ce qui serait fait.
 */
const admin = require('firebase-admin');
const [fichier, chemin] = process.argv.slice(2).filter((a) => a !== '--essai');
const essai = process.argv.includes('--essai');
if (!fichier || !chemin || !chemin.startsWith('seances/')) { console.error('Usage : seance-video-envoyer.cjs <fichier.mp4> seances/<nom>.mp4 [--essai]'); process.exit(1); }
const bucket = process.env.FIREBASE_STORAGE_BUCKET || 'health-e-af2bf.firebasestorage.app';
if (essai) { console.log(`Essai : ${fichier} → gs://${bucket}/${chemin} (video/mp4, privé)`); process.exit(0); }
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)), storageBucket: bucket });
admin.storage().bucket().upload(fichier, { destination: chemin, metadata: { contentType: 'video/mp4', cacheControl: 'private, max-age=3600' } })
  .then(() => console.log(`Envoyé : gs://${bucket}/${chemin}`))
  .catch((e) => { console.error(e.message); process.exit(1); });
