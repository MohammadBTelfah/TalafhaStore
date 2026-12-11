const mongoose = require('mongoose');
const cartSchema = new mongoose.Schema({
    user : { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items:[
        {
            product : { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
            quantity: { type: Number, required: true, default: 1 },
        }
    ],
    variant: { type: String } // Optional field for product variants
    
}, { timestamps: true });
// every cart request looks the cart up by its owner
cartSchema.index({ user: 1 });

module.exports = mongoose.model('Cart', cartSchema);