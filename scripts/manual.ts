process.env.CAPY_MANUAL='1'
process.env.PORT??='3025'
await import('../src/server/main')
