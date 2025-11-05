const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express();
require('dotenv').config();
var jwt = require('jsonwebtoken');
const admin = require("firebase-admin");
const port = process.env.PORT || 3000;

const serviceAccount = require("./smart-deals-firebase-adminsdk.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


app.use(cors());
app.use(express.json());

// const logger = (req, res, next) =>{
//     console.log("loging info");
//     next();
// }

// const verifyFireBaseToken = async(req, res, next) =>{
//     console.log("middle wire loging", req.headers.authorization);
//     if(!req.headers.authorization){
//         return res.status(401).send({message: 'unauthorizatio access'});
//     }
//     const token = req.headers.authorization.split(" ")[1];
//     if(!token){
//         return res.status(401).send({message: 'unauthorize access'});
//     }
//     try{
//        const userInfo = await admin.auth().verifyIdToken(token);
//        console.log("after token validation", userInfo)
//        req.token_email = userInfo.email;
//     //    console.log("rkkk", req.token_email)
//         next();
//     }
//     catch{
//         console.log("invalid")
//         return res.status(401).send({message: 'unauthorize access'});
//     }
// }

// const verifyJWTtoken = (req, res, next) =>{
//     console.log("in middle ware", req.headers);
//     const authorization = req.headers.authorization;
//     if(!authorization){
//         return res.status(401).send({message: "unauthorize access"});
//     }
//     const token = authorization.split(" "[1]);
//     if(!token){
//         return res.status(401).send({message: "unauthorize access"});
//     }
//     jwt.verify(token, process.env.JWT_SECRET, (err, decoded) =>{
//         if(err){
//             return res.status(401).send({message: "unauthorize access"});
//         }
//         console.log("after decoded: ", decoded);
//         req.token_email = decoded.email
//         next();
//     })
    
// }

const verifyFirebaseToken = async(req, res, next) =>{
    const authorization = req.headers.authorization;
    if(!authorization){
        return res.status(401).send({message: "unauthorize access"});
    }
    const token = authorization.split(" ")[1]
    if(!token){
        return res.status(401).send({message: "unauthorize access"});
    }
    try{
        const decoded = await admin.auth().verifyIdToken(token);
        console.log("inside token", decoded)
        req.token_email = decoded.email;
        next();
    }
    catch{
        return res.status(401).send({message: "unauthorize access"});
    }
    
}

// Cd1MgtG97LiiqAGf
// smart-deals2
const uri = `mongodb+srv://smart-deals2:Cd1MgtG97LiiqAGf@cluster0.hlyuouh.mongodb.net/?appName=Cluster0`;
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

app.get('/', (req, res)=>{
    res.send("smart deals server 2 running");
})

async function run(){
    try{
        await client.connect();

        // const db = client.db('productsDB');
        // const productsCollection = db.collection('products');

        // app.get('/products', async(req, res)=>{
        //     const cursor = productsCollection.find();
        //     const reslut = await cursor.toArray();
        //     res.send(reslut);
        // })

        const db = client.db("productsDB");
        const productsCollection = db.collection('products');
        const bidsCollection = db.collection('bids');
        const usersCollection = db.collection('users');


    // jwt related apis here
    app.post('/getToken', (req, res)=>{
        const loggedUser = req.body;
        const token = jwt.sign(loggedUser, process.env.JWT_SECRET, {expiresIn: '1h'});
        res.send({token: token});
    })


        // user related apis here
        app.post('/users', async (req, res) => {
            const newUser = req.body;
            const email = req.body.email;
            const query = {email: email};
            const existingUser = await usersCollection.findOne(query);
            if(existingUser){
                res.send({message: "user aleready exist"})
            }
            else{
                const result = await usersCollection.insertOne(newUser);
                res.send(result);
            }
            
        })

        // PRODUCTS RELETADE APIS
        // get all data
        app.get('/products', async (req, res) => {
            // const projectField = { title: 1, price_min: 1, price_max: 1, image: 1}
            // const cursor = productsCollection.find().sort({price_min: -1}).limit(5).project(projectField);
            console.log(req.query)
            const email = req.query.email;
            const query = {};
            if (email) {
                query.email = email;
            }
            const cursor = productsCollection.find(query);
            const allValues = await cursor.toArray();
            res.send(allValues);
        })

        // latest products
        app.get('/latest-products', async(req, res) =>{
            const cursor = productsCollection.find().sort({created_at: -1}).limit(6);
            const result = await cursor.toArray();
            res.send(result);
        })

        // get specific data
        app.get('/products/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await productsCollection.findOne(query);
            res.send(result);

        })

        // create
        app.post('/products', verifyFirebaseToken, async (req, res) => {
            console.log("header axios secure", req.headers);
            const newProduct = req.body;
            const result = await productsCollection.insertOne(newProduct);
            res.send(result);
        })

        // update
        app.patch('/products/:id', async (req, res) => {
            const id = req.params.id;
            const updateProducts = req.body;
            const query = { _id: new ObjectId(id) };
            const update = {
                $set: {
                    name: updateProducts.name,
                    price: updateProducts.price
                }
            }
            const option = {};
            const result = await productsCollection.updateOne(query, update, option);
            res.send(result)

        })

        // delete
        app.delete('/products/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await productsCollection.deleteOne(query);
            res.send(result);
        })


        // bids related apis here

        // app.get('/bids', verifyJWTtoken, async(req, res)=>{
        //     // console.log("headers", req.headers)
        //     const email = req.query.email;
        //     const query = {};
        //     if(email){
        //         query.buyer_email = email;
        //     }
        //     if(email !== req.token_email){
        //         return res.status(403).send({message: "forbiden access"});
        //     }
        //     const cursor = bidsCollection.find(query);
        //     const result = await cursor.toArray()
        //     res.send(result)
        // })

        // get ALL items with firebase jwt token verification
        // app.get('/bids', logger, verifyFireBaseToken, async (req, res) => {
        //     const email = req.query.email;
        //     // console.log("headers", req)
        //     // console.log("headers", req.headers)
        //     const query = {};
        //     if (email) {
        //         // if(email !== token_email){
        //         //     return res.status(403).send({message: "forbiden access"})
        //         // }
        //         query.buyer_email = email
        //     }
        //     const cursor = bidsCollection.find(query);
        //     const result = await cursor.toArray();
        //     res.send(result);
        // })


        // token verify using axios secure
        app.get('/bids', verifyFirebaseToken, async(req, res)=>{
            const email = req.query.email;
            const query = {};
            if(email){
                query.buyer_email = email;
            }
            if(email !== req.token_email){
                return res.status(403).send({message: "forbiden access"})
            }
            const cursor = bidsCollection.find(query);
            const reslut = await cursor.toArray();
            res.send(reslut);
        })

        // GET SPECIFIC ITEMS
        app.get('/products/bids/:productId', async (req, res) => {
            const productId = req.params.id;
            const query = { productId: productId };
            const curson = bidsCollection.find(query);
            const result = await curson.toArray();
            res.send(result);
        })

        // app.get('/bids', async(req,res)=>{
        //     const query = {};
        //     if(query.email){
        //         query.buyer_email = email
        //     }
        //     const cursor = bidsCollection.find(query);
        //     const result = await cursor.toArray();
        //     res.send(result);
        // })

        // delete bids
        app.delete('/bids/:id', async(req, res)=>{
            const id = req.params.id;
            const query = {_id: new ObjectId(id)};
            const result = await bidsCollection.deleteOne(query);
            res.send(result);
        })

        // CREATE items
        app.post('/bids', async (req, res) => {
            const newBids = req.body;
            const result = await bidsCollection.insertOne(newBids);
            res.send(result);
        })

        await client.db("admin").command({ ping: 1});
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    }
    finally{
        // await client.close();
    }
}
run().catch(console.dir);

app.listen(port, ()=>{
    console.log(`smart deals server running on port ${port}`)
})