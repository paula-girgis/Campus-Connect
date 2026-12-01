import { User } from '../../../DB/models/user.model.js';
import { Message } from '../../../DB/models/message.model.js';

export async function sendMessage(req, res) {
    const { receiverEmail, content } = req.validated;
    const receiver = await User.findOne({ email: receiverEmail }).select('_id').lean();
    if (!receiver) throw new Error('User not found', { cause: 404 });
    const message = await Message.create({ sender: req.user._id, receiver: receiver._id, content });
    res.status(201).json(message);
}

export async function GetMessage(req, res) {
    const { user1, user2 } = req.validated;
    const viewer = req.user._id.toString();
    if (viewer !== user1 && viewer !== user2) throw new Error('Forbidden', { cause: 403 });

    const messages = await Message.find({
        $or: [{ sender: user1, receiver: user2 }, { sender: user2, receiver: user1 }]
    })
        .sort({ timestamp: 1, _id: 1 })
        .populate('sender', 'FirstName')
        .populate('receiver', 'FirstName')
        .select('content timestamp read sender receiver').lean();

    const unread = messages.filter(message => !message.read && viewer === message.receiver?._id.toString());
    if (unread.length) {
        await Message.updateMany({ _id: { $in: unread.map(message => message._id) }, receiver: viewer }, { $set: { read: true } });
        for (const message of unread) message.read = true;
    }
    res.json(messages.map(message => ({
        senderName: message.sender?.FirstName ?? null,
        receiverName: message.receiver?.FirstName ?? null,
        content: message.content,
        timestamp: message.timestamp,
        status: message.read ? 'read' : 'unread'
    })));
}

export async function GetChatsOverview(req, res) {
    const currentUser = req.user._id;
    if (currentUser.toString() !== req.validated.id) throw new Error('Forbidden', { cause: 403 });
    const messages = await Message.aggregate([
        { $match: { $or: [{ sender: currentUser }, { receiver: currentUser }] } },
        {
            $set: { otherUser: { $cond: [{ $eq: ['$sender', currentUser] }, '$receiver', '$sender'] } }
        },
        { $sort: { timestamp: -1, _id: -1 } },
        {
            $group: {
                _id: '$otherUser',
                lastMessage: { $first: '$content' },
                timestamp: { $first: '$timestamp' },
                read: { $first: '$read' }
            }
        },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: '$user' },
        { $sort: { timestamp: -1, _id: -1 } },
        {
            $project: {
                userId: '$_id',
                name: '$user.FirstName',
                lastMessage: 1,
                timestamp: 1,
                status: { $cond: ['$read', 'read', 'unread'] }
            }
        }
    ]);
    res.json(messages);
}
