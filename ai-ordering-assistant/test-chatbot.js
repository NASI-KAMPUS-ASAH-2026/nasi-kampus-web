import { handleCustomerMessage } from './chatbot.js';

const questions = [
    'Bagaimana cara memesan makanan?',
    'Min, saya mau order nasi kampus.',
    'Siapa presiden Indonesia?'
];

for (const question of questions) {
    const result = await handleCustomerMessage(question);

    console.log('\n================================');
    console.log('PERTANYAAN:', question);
    console.log('INTENT:', result.intent);
    console.log('JAWABAN:', result.answer);
    console.log('STATUS:', result.success);
}
