// Scratch experiments only: never imported by the API. Deletes its own temporary records.
import mongoose from 'mongoose';
import { connectDatabase } from './db.js';
import Book from './models/Book.js';
import Author from './models/Author.js';
const out={};let writer;
try {
 await connectDatabase();
 writer=await Author.create({name:`Scratch author ${Date.now()}`});
 const book=await Book.create({title:'Scratch case test',author:writer._id,year:2020});
 try {await Book.create({title:'SCRATCH CASE TEST',author:writer._id,year:2020});}
 catch(e){out.duplicate={name:e.name,code:e.code};}
 const future=new Date().getFullYear()+1;
 const unchecked=await Book.findByIdAndUpdate(book._id,{year:future},{returnDocument:'after'});
 out.updateWithoutValidators={storedYear:unchecked.year};
 await Book.findByIdAndUpdate(book._id,{year:2020});
 try {await Book.findByIdAndUpdate(book._id,{year:future},{runValidators:true});}
 catch(e){out.updateWithValidators={name:e.name,field:Object.keys(e.errors)[0]};}
 // Bypass the API's guard only here to observe a dangling reference, then restore it.
 const original=writer.toObject();await Author.findByIdAndDelete(writer._id);
 const response=await fetch(`http://localhost:3000/api/books/${book.id}`);
 out.deletedReference={status:response.status,book:await response.json()};
 await Author.create(original);
 const extra=[];for(let i=0;i<2;i++)extra.push({title:`Scratch extra ${i}`,author:writer._id,year:2020});await Book.create(extra);
 const queries=[];mongoose.set('debug',(collection,method,query)=>queries.push({collection,method,query}));
 const populated=await Book.find().limit(10).populate('author','name');mongoose.set('debug',false);
 out.populate={books:populated.length,queryCount:queries.length,queries};
 const lean=await Book.findById(book._id).lean();const normal=(await Book.findById(book._id)).toJSON();
 out.lean={plainHasUnderscoreId:'_id' in lean,plainHasId:'id' in lean,normalHasUnderscoreId:'_id' in normal,normalHasId:'id' in normal};
 out.idChecks={hex:{isValid:mongoose.isValidObjectId(book.id),strict:mongoose.isObjectIdOrHexString(book.id)},document:{isValid:mongoose.isValidObjectId(book),strict:mongoose.isObjectIdOrHexString(book)},malformed:{isValid:mongoose.isValidObjectId('bad'),strict:mongoose.isObjectIdOrHexString('bad')}};
 console.log(JSON.stringify(out,null,2));
}finally{mongoose.set('debug',false);if(writer){await Book.deleteMany({author:writer._id});await Author.deleteMany({_id:writer._id});}await mongoose.disconnect();}
