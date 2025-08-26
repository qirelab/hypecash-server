const fs = require('fs');

const data = [{
  "_id": {
    "$oid": "6836dea54f45263037fb879a"
  },
  "userUid": "0JG6JXPb2KUS7e8e68GkPpBTeuz1",
  "amount": 5000,
  "type": "credit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-05-28T10:00:05.392Z"
  }
},
{
  "_id": {
    "$oid": "6836e37f9c8ed4f8d5943752"
  },
  "userUid": "0JG6JXPb2KUS7e8e68GkPpBTeuz1",
  "amount": 5000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-05-28T10:20:47.265Z"
  }
},
{
  "_id": {
    "$oid": "6836e7e4ab6cd3bf4c7cdb31"
  },
  "userUid": "0JG6JXPb2KUS7e8e68GkPpBTeuz1",
  "amount": 5000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-05-28T10:39:32.179Z"
  }
},
{
  "_id": {
    "$oid": "68375d68ab6cd3bf4c7cdb35"
  },
  "userUid": "d9u4GCW5ziaAEseP7qMbj9pNJBj2",
  "amount": 80000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-05-28T19:00:56.133Z"
  }
},
{
  "_id": {
    "$oid": "68376d06ab6cd3bf4c7cdb37"
  },
  "userUid": "d9u4GCW5ziaAEseP7qMbj9pNJBj2",
  "amount": 80000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-05-28T20:07:34.111Z"
  }
},
{
  "_id": {
    "$oid": "683cb197d02012ed5cf00b40"
  },
  "userUid": "d9u4GCW5ziaAEseP7qMbj9pNJBj2",
  "amount": 5000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-06-01T20:01:27.539Z"
  }
},
{
  "_id": {
    "$oid": "6840bc2f3ae8d54005b68305"
  },
  "userUid": "d9u4GCW5ziaAEseP7qMbj9pNJBj2",
  "amount": 10000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-06-04T21:35:43.739Z"
  }
},
{
  "_id": {
    "$oid": "6841d6fd72502a5f50fee84e"
  },
  "userUid": "K9F5iC3D1vdveXyHwrQm5lwBFIj1",
  "amount": 400,
  "type": "credit",
  "reason": "task_completed",
  "relatedEntityId": "cda5968a-479b-4dc5-8aa7-59ecf4c11d0d",
  "createdAt": {
    "$date": "2025-06-05T17:42:21.292Z"
  }
},
{
  "_id": {
    "$oid": "6841ded972502a5f50fee84f"
  },
  "userUid": "d9u4GCW5ziaAEseP7qMbj9pNJBj2",
  "amount": 0,
  "type": "credit",
  "reason": "task_completed",
  "relatedEntityId": "b31a2e57-d17d-41d6-82ef-d7feebf4acfb",
  "createdAt": {
    "$date": "2025-06-05T18:15:53.925Z"
  }
},
{
  "_id": {
    "$oid": "6841e2c672502a5f50fee850"
  },
  "userUid": "d9u4GCW5ziaAEseP7qMbj9pNJBj2",
  "amount": 0,
  "type": "credit",
  "reason": "task_reconciled",
  "relatedEntityId": "cda5968a-479b-4dc5-8aa7-59ecf4c11d0d",
  "createdAt": {
    "$date": "2025-06-05T18:32:38.262Z"
  }
},
{
  "_id": {
    "$oid": "6841e55272502a5f50fee851"
  },
  "userUid": "d9u4GCW5ziaAEseP7qMbj9pNJBj2",
  "amount": 800,
  "type": "credit",
  "reason": "task_completed",
  "relatedEntityId": "3826586c-1642-4934-bc0f-11f80ff42427",
  "createdAt": {
    "$date": "2025-06-05T18:43:30.750Z"
  }
},
{
  "_id": {
    "$oid": "6841e58872502a5f50fee852"
  },
  "userUid": "d9u4GCW5ziaAEseP7qMbj9pNJBj2",
  "amount": 0,
  "type": "credit",
  "reason": "task_completed",
  "relatedEntityId": "b5f6740e-2a9b-11f0-8c54-069eb31df495",
  "createdAt": {
    "$date": "2025-06-05T18:44:24.642Z"
  }
},
{
  "_id": {
    "$oid": "6841e58b72502a5f50fee853"
  },
  "userUid": "d9u4GCW5ziaAEseP7qMbj9pNJBj2",
  "amount": 150000,
  "type": "credit",
  "reason": "task_completed",
  "relatedEntityId": "b5f6fc8a-2a9b-11f0-8bac-069eb31df495",
  "createdAt": {
    "$date": "2025-06-05T18:44:27.404Z"
  }
},
{
  "_id": {
    "$oid": "6842b11272502a5f50fee854"
  },
  "userUid": "0JG6JXPb2KUS7e8e68GkPpBTeuz1",
  "amount": 10000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-06-06T09:12:50.058Z"
  }
},
{
  "_id": {
    "$oid": "6842b1c872502a5f50fee856"
  },
  "userUid": "0JG6JXPb2KUS7e8e68GkPpBTeuz1",
  "amount": 5000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-06-06T09:15:52.602Z"
  }
},
{
  "_id": {
    "$oid": "685c6705e3666b5ae25a303b"
  },
  "userUid": "d9u4GCW5ziaAEseP7qMbj9pNJBj2",
  "amount": 5000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-06-25T21:15:49.036Z"
  }
},
{
  "_id": {
    "$oid": "686266ead78f0e7a24d2d6e5"
  },
  "userUid": "Tx8zklDNESSRSlH1aF8s5I4ykKm1",
  "amount": 5000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-06-30T10:28:58.982Z"
  }
},
{
  "_id": {
    "$oid": "68626b33aa3ffc42eb668864"
  },
  "userUid": "Tx8zklDNESSRSlH1aF8s5I4ykKm1",
  "amount": 5000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-06-30T10:47:15.022Z"
  }
},
{
  "_id": {
    "$oid": "68626df21d40cbea569335bd"
  },
  "userUid": "Tx8zklDNESSRSlH1aF8s5I4ykKm1",
  "amount": 5000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-06-30T10:58:58.777Z"
  }
},
{
  "_id": {
    "$oid": "68626e6b6d4181b645fa9370"
  },
  "userUid": "Tx8zklDNESSRSlH1aF8s5I4ykKm1",
  "amount": 5000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-06-30T11:00:59.160Z"
  }
},
{
  "_id": {
    "$oid": "68626fd0d78f0e7a24d2d6e7"
  },
  "userUid": "Tx8zklDNESSRSlH1aF8s5I4ykKm1",
  "amount": 5000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-06-30T11:06:56.496Z"
  }
},
{
  "_id": {
    "$oid": "68650e444b747860f6959957"
  },
  "userUid": "0JG6JXPb2KUS7e8e68GkPpBTeuz1",
  "amount": 140,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-02T10:47:32.578Z"
  }
},
{
  "_id": {
    "$oid": "6865140a4b747860f6959958"
  },
  "userUid": "0JG6JXPb2KUS7e8e68GkPpBTeuz1",
  "amount": 5000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-07-02T11:12:10.617Z"
  }
},
{
  "_id": {
    "$oid": "686515684b747860f695995a"
  },
  "userUid": "0JG6JXPb2KUS7e8e68GkPpBTeuz1",
  "amount": 5000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-07-02T11:18:00.773Z"
  }
},
{
  "_id": {
    "$oid": "686aaaadfad521d60f5159e4"
  },
  "userUid": "PhjitHZlRRXue4msKqvQTgfSY6w2",
  "amount": 140,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-06T16:56:13.815Z"
  }
},
{
  "_id": {
    "$oid": "686aaab0fad521d60f5159e5"
  },
  "userUid": "PhjitHZlRRXue4msKqvQTgfSY6w2",
  "amount": 140,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-06T16:56:16.373Z"
  }
},
{
  "_id": {
    "$oid": "686aaae5a375222be6661dd9"
  },
  "userUid": "wRmaM2HFnpQTLmOth4vvRpGYufh2",
  "amount": 140,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-06T16:57:09.704Z"
  }
},
{
  "_id": {
    "$oid": "686aaae8a375222be6661dda"
  },
  "userUid": "wRmaM2HFnpQTLmOth4vvRpGYufh2",
  "amount": 140,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-06T16:57:12.171Z"
  }
},
{
  "_id": {
    "$oid": "686aab2cd8331927de90a95a"
  },
  "userUid": "qqzL5mFBzfScLSN2tlcCokTzdaf1",
  "amount": 140,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-06T16:58:20.739Z"
  }
},
{
  "_id": {
    "$oid": "686aab2fd8331927de90a95b"
  },
  "userUid": "qqzL5mFBzfScLSN2tlcCokTzdaf1",
  "amount": 140,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-06T16:58:23.158Z"
  }
},
{
  "_id": {
    "$oid": "686aab82713d0ce2ad261d16"
  },
  "userUid": "qqzL5mFBzfScLSN2tlcCokTzdaf1",
  "amount": 280,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-06T16:59:46.094Z"
  }
},
{
  "_id": {
    "$oid": "686aab84713d0ce2ad261d17"
  },
  "userUid": "qqzL5mFBzfScLSN2tlcCokTzdaf1",
  "amount": 280,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-06T16:59:48.575Z"
  }
},
{
  "_id": {
    "$oid": "686fa11aa4a5e5ae9d8e99db"
  },
  "userUid": "MYWFzAxMOleF5qpNi6WQP3Dttot1",
  "amount": 100,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-10T11:16:42.308Z"
  }
},
{
  "_id": {
    "$oid": "686fa20b7dd64fc83a6d692e"
  },
  "userUid": "ipTcagNR0xdNdCezIEjg0GrPf5Z2",
  "amount": 5000,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-10T11:20:43.894Z"
  }
},
{
  "_id": {
    "$oid": "686fa27032994b6058af5e87"
  },
  "userUid": "4IsFSiT7a7NHAmWL3f69JXLMFnN2",
  "amount": 5100,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-10T11:22:24.673Z"
  }
},
{
  "_id": {
    "$oid": "686fa572bcc92e287b5ba06f"
  },
  "userUid": "0yTt2PSHZvSMtzsZETtlRVYcdXw2",
  "amount": 7000.000000000001,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-10T11:35:14.286Z"
  }
},
{
  "_id": {
    "$oid": "686fa5bfa9d30290ef860a35"
  },
  "userUid": "EVkOSRZNfSdATgVZlnoI2zmos2b2",
  "amount": 700.0000000000001,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-10T11:36:31.648Z"
  }
},
{
  "_id": {
    "$oid": "686fa619d50bdc26db6f8c58"
  },
  "userUid": "HlyMLwHR75efLfOuZ6fitaCpeIR2",
  "amount": 14000.000000000002,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-10T11:38:01.110Z"
  }
},
{
  "_id": {
    "$oid": "68702bf0710680fcdd13a942"
  },
  "userUid": "d9u4GCW5ziaAEseP7qMbj9pNJBj2",
  "amount": 6250,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-10T21:09:04.527Z"
  }
},
{
  "_id": {
    "$oid": "687a5e07575727eaf042fd99"
  },
  "userUid": "0JG6JXPb2KUS7e8e68GkPpBTeuz1",
  "amount": 80000,
  "type": "credit",
  "reason": "affiliates_claim",
  "createdAt": {
    "$date": "2025-07-18T14:45:27.976Z"
  }
},
{
  "_id": {
    "$oid": "6883b1d994c71acc14ede7c6"
  },
  "userUid": "0JG6JXPb2KUS7e8e68GkPpBTeuz1",
  "amount": 100000,
  "type": "debit",
  "reason": "cashout",
  "createdAt": {
    "$date": "2025-07-25T16:33:29.243Z"
  }
}]


function escapeString(str) {
  return str.replace(/'/g, "''");
}

function generateInsertStatement(data) {
  const values = data.map(item => {
    const id = item._id.$oid;
    const userUid = escapeString(item.userUid);
    const amount = item.amount;
    const type = escapeString(item.type);
    const reason = escapeString(item.reason);
    const relatedEntityId = item.relatedEntityId ? `'${escapeString(item.relatedEntityId)}'` : 'NULL';
    const createdAt = new Date(item.createdAt.$date).toISOString();

    return `(
  '${userUid}',
  ${amount},
  '${type}',
  '${reason}',
  ${relatedEntityId},
  '${createdAt}'
)`;
  }).join(',\n');

  return `INSERT INTO balance_transactions (
    id,
    "userUid",
    amount,
    type,
    reason,
    "relatedEntityId",
    "createdAt"
  ) VALUES
  ${values};
  `;
}

const sql = generateInsertStatement(data);

fs.writeFile('insert_balance_transactions.sql', sql, (err) => {
  if (err) {
    console.error('Ошибка записи файла:', err);
  } else {
    console.log('SQL-запросы успешно записаны в insert_balance_transactions.sql');
  }
});
