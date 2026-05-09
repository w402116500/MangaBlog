npm run package
npm install --production
mv .env.production .env
npx prisma generate
npx prisma migrate deploy
pm2 restart my-manga-blog