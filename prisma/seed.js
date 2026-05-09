import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
    // 清理数据
    await prisma.comment.deleteMany();
    await prisma.page.deleteMany();
    await prisma.chapter.deleteMany();
    await prisma.series.deleteMany();
    // 创建一个日漫系列
    const onePiece = await prisma.series.create({
        data: {
            title: 'One Piece',
            slug: 'one-piece',
            description: 'The King of Pirates!',
            author: 'Eiichiro Oda',
            type: 'page', // 日漫
            coverUrl: 'https://placehold.co/400x600?text=One+Piece', // 使用占位图
            status: 'ongoing',
        },
    });
    // 创建一个韩漫系列
    const soloLeveling = await prisma.series.create({
        data: {
            title: 'Solo Leveling',
            slug: 'solo-leveling',
            description: 'The weakest hunter becomes the strongest.',
            author: 'Chugong',
            type: 'scroll', // 韩漫
            coverUrl: 'https://placehold.co/400x600?text=Solo+Leveling',
            status: 'completed',
        },
    });
    // 给 One Piece 创建一章
    await prisma.chapter.create({
        data: {
            seriesId: onePiece.id,
            number: 1100,
            title: 'New Adventure',
            content: '## 译者吐槽\n\n这一话真的太燃了！路飞终于...',
            coverUrl: 'https://placehold.co/600x400?text=OP+1100',
            pages: {
                create: [
                    { url: 'https://placehold.co/800x1200?text=Page+1', order: 1, width: 800, height: 1200 },
                    { url: 'https://placehold.co/800x1200?text=Page+2', order: 2, width: 800, height: 1200 },
                    { url: 'https://placehold.co/1600x1200?text=Double+Page+3', order: 3, width: 1600, height: 1200 }, // 测试跨页
                ]
            }
        }
    });
    // 给 Solo Leveling 创建一章
    await prisma.chapter.create({
        data: {
            seriesId: soloLeveling.id,
            number: 179,
            title: 'Final Battle',
            content: 'It is over.',
            coverUrl: 'https://placehold.co/600x400?text=SL+179',
            pages: {
                create: [
                    { url: 'https://placehold.co/800x2000?text=Scroll+1', order: 1, width: 800, height: 2000 },
                    { url: 'https://placehold.co/800x2000?text=Scroll+2', order: 2, width: 800, height: 2000 },
                ]
            }
        }
    });
    console.log('Seeding finished.');
}
main()
    .then(async () => {
    await prisma.$disconnect();
})
    .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
});
